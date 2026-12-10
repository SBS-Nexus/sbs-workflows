import {
  istBestaetigt,
  RetentionLimitExceededError,
  ueberschreitetLoeschgrenze,
  type RetentionConfirmation,
} from '@/server/retention/limit';
import type {
  RetentionMode,
  RetentionRule,
  RetentionRuleResult,
  RetentionRunReport,
  RetentionRunStatus,
} from '@/server/retention/types';

/**
 * Führt eine Menge von Aufbewahrungsregeln aus und schreibt ein Protokoll.
 *
 * Bewusst ohne `server-only` und ohne Prisma: Der Lauf kennt nur die
 * Schnittstelle `RetentionRule`. Dadurch lässt er sich mit eingeschleusten
 * Regeln auf der Unit-Ebene prüfen — auch der Teilfehlerfall, der sich mit
 * echten Tabellen kaum herbeiführen ließe.
 *
 * `now` kommt von außen. Ohne das wäre die Grenze nicht prüfbar: Ein Test, der
 * `new Date()` aus dem Inneren gegen `new Date()` von außen vergleicht, prüft
 * die Uhr und nicht die Regel.
 */

export interface RetentionRunOptions {
  rules: readonly RetentionRule[];
  mode: RetentionMode;
  now: Date;
  runId: string;
  /** Freigaben für große Löschmengen. Ohne Angabe ist nichts freigegeben. */
  confirmations?: readonly RetentionConfirmation[];
  /** Wird je Regel aufgerufen, sobald ihr Ergebnis feststeht. */
  onRuleFinished?: (result: RetentionRuleResult) => void;
}

const MILLISEKUNDEN_JE_TAG = 24 * 60 * 60 * 1000;

/**
 * Grenze für eine Frist in Tagen. Einzige Rechenstelle; Regeln, die keine
 * eigene Grenze brauchen, verweisen darauf.
 */
export function cutoffFromDays(now: Date, retentionDays: number): Date {
  return new Date(now.getTime() - retentionDays * MILLISEKUNDEN_JE_TAG);
}

async function regelAusfuehren(
  rule: RetentionRule,
  mode: RetentionMode,
  now: Date,
  confirmations: readonly RetentionConfirmation[],
): Promise<RetentionRuleResult> {
  const begonnen = Date.now();
  const basis = { ruleId: rule.id, dataCategory: rule.dataCategory };
  let retentionDays = 0;
  let cutoffIso: string | undefined;
  let candidateCount = 0;
  let totalCount = 0;
  let deletedCount = 0;
  let confirmationRequired = false;

  try {
    retentionDays = rule.retentionDays();

    // Eine negative Frist ergäbe eine Grenze in der ZUKUNFT — und damit eine
    // Bedingung, auf die jede Zeile passt. Heute kann das nicht auftreten,
    // weil beide Fristen über `env.ts` geprüft werden:
    // `ATTEMPT_RETENTION_DAYS` als `int().min(0)`, `AUDIT_RETENTION_DAYS`
    // (E07) als `int().min(1)`. Diese Zusicherung gehört aber den Variablen,
    // nicht dem Rahmen: `RetentionRule.retentionDays()` darf jede Zahl
    // liefern, und eine spätere Regel muss ihre Frist nicht aus `env.ts`
    // beziehen. Deshalb steht die Prüfung hier, wo die Grenze entsteht, und
    // nicht nur dort, wo heute zufällig ihre Werte herkommen. Nicht ganzzahlige Werte
    // fallen mit heraus: Sie sind kein Sicherheitsproblem, aber die
    // Schnittstelle sagt Tage, und ein Bruchteil eines Tages ist keine.
    if (!Number.isInteger(retentionDays) || retentionDays < 0) {
      throw new RangeError('Aufbewahrungsfrist muss eine ganze Zahl >= 0 sein.');
    }

    // Frist 0 heißt ABGESCHALTET, nicht "alles löschen, was älter als jetzt
    // ist". Die Unterscheidung steht auch im Protokoll: `skipped-disabled`
    // ist etwas anderes als "gelaufen, nichts gefunden".
    if (retentionDays === 0) {
      return {
        ...basis,
        status: 'skipped-disabled',
        retentionDays,
        candidateCount: 0,
        totalCount: 0,
        deletedCount: 0,
        confirmationRequired: false,
        durationMs: Date.now() - begonnen,
      };
    }

    // EINE Grenze für beide Wege. Zählen und Löschen dürfen nicht je eigene
    // Formeln haben, sonst misst der Trockenlauf etwas anderes als der
    // Ernstfall es tut.
    const cutoff = rule.cutoffAt(new Date(now.getTime()), retentionDays);
    const cutoffMs = cutoff.getTime();
    cutoffIso = new Date(cutoffMs).toISOString();

    // `Date` ist in JavaScript veränderlich. Eine Regel darf durch einen
    // Setter in `countCandidates` nicht unbemerkt die Grenze verändern, die
    // anschließend `deleteCandidates` sieht. Beide bekommen deshalb eigene
    // Objekte mit exakt demselben Zeitwert.
    candidateCount = await rule.countCandidates(new Date(cutoffMs));
    totalCount = await rule.countTotal();

    // Die Bremse wird in beiden Modi gerechnet. Nur so sagt der Trockenlauf
    // voraus, ob der Ernstfall anhielte. Gelöscht wird erst danach: Eine
    // unbestätigte Menge verlässt die Regel als Fehler, bevor eine Zeile fällt.
    confirmationRequired =
      ueberschreitetLoeschgrenze(candidateCount, totalCount) &&
      !istBestaetigt(confirmations, rule.id, retentionDays, candidateCount);

    if (mode === 'execute') {
      if (confirmationRequired) throw new RetentionLimitExceededError();
      deletedCount = await rule.deleteCandidates(new Date(cutoffMs));
    }

    return {
      ...basis,
      status: 'success',
      retentionDays,
      cutoff: cutoffIso,
      candidateCount,
      totalCount,
      deletedCount,
      confirmationRequired,
      durationMs: Date.now() - begonnen,
    };
  } catch (error) {
    return {
      ...basis,
      status: 'failed',
      retentionDays,
      ...(cutoffIso ? { cutoff: cutoffIso } : {}),
      candidateCount,
      totalCount,
      deletedCount,
      confirmationRequired,
      durationMs: Date.now() - begonnen,
      errorType: error instanceof Error ? error.name : 'unbekannt',
    };
  }
}

function gesamtstatus(ergebnisse: readonly RetentionRuleResult[]): RetentionRunStatus {
  const gescheitert = ergebnisse.filter((e) => e.status === 'failed').length;
  if (gescheitert === 0) return 'success';
  return gescheitert === ergebnisse.length ? 'failed' : 'partial-failure';
}

/**
 * Regeln laufen NACHEINANDER und UNABHÄNGIG.
 *
 * Unabhängig heißt: Eine scheiternde Regel hält die übrigen nicht auf, und
 * schon gelöschte Daten einer früheren Regel werden nicht zurückgerollt. Der
 * naheliegende Gegenentwurf — alles in eine Transaktion — wäre hier falsch:
 * Die Fristen verschiedener Datenarten haben nichts miteinander zu tun, und
 * eine kaputte Regel dürfte nicht dafür sorgen, dass auf Dauer gar nichts mehr
 * aufgeräumt wird.
 *
 * Nacheinander statt gleichzeitig, damit sich die Regeln nicht um denselben
 * Verbindungspool streiten; die Läufe sind selten und dürfen dauern.
 */
export async function runRetention(options: RetentionRunOptions): Promise<RetentionRunReport> {
  const { rules, mode, now, runId, confirmations = [], onRuleFinished } = options;
  const startedAt = new Date();
  const ergebnisse: RetentionRuleResult[] = [];

  for (const rule of rules) {
    const ergebnis = await regelAusfuehren(rule, mode, now, confirmations);
    ergebnisse.push(ergebnis);
    onRuleFinished?.(ergebnis);
  }

  const finishedAt = new Date();

  return {
    runId,
    mode,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationMs: finishedAt.getTime() - startedAt.getTime(),
    status: gesamtstatus(ergebnisse),
    totalCandidateCount: ergebnisse.reduce((summe, e) => summe + e.candidateCount, 0),
    totalDeletedCount: ergebnisse.reduce((summe, e) => summe + e.deletedCount, 0),
    rules: ergebnisse,
  };
}
