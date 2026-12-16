import 'server-only';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import type { Fehlerangaben } from '../fehlerbericht/fehlerbericht.ts';
import { datenbank } from '../organisation/datenbank.ts';
import { beendeMitgliedschaften } from '../organisation/dienst.ts';
import { dienstkontoEingerichtet, kontotoken } from '../organisation/dienstkonto.ts';
import { hubKonto } from './einstellungen.ts';
import { kontoAuskunft, KontoUnklar, type KontoBefund } from './konto-auskunft.ts';
import { protokoll, type Stufe } from './protokoll.ts';
import { sperreEintragen } from './sperrliste.ts';
import { planeRegelmaessig } from './vermerk-zeitplan.ts';

/**
 * Holt verpasste Löschungen nach. Wird ein Konto gelöscht, meldet ZITADEL das
 * dem Hub genau einmal (`konto-ereignis.ts`). War der Hub gerade gestört,
 * blieben die Mitgliedschaften stehen. Darum schlägt er regelmäßig jede
 * Kennung aus `memberships` und `offer_requests` beim Konto nach und tut für
 * gelöschte Konten dasselbe wie das Ereignis: Sitzungen sperren,
 * Mitgliedschaften beenden, den Namen aus Angebotsanfragen nehmen.
 *
 * Das löscht endgültig. Deshalb gilt:
 * - Nur eine belegte Löschung zählt (`konto-auskunft.ts`).
 * - Erst alle fragen, dann löschen. Bleibt auch nur eine Antwort unklar
 *   (Störung, Zeitüberschreitung, fehlende Berechtigung), endet der Lauf, ohne
 *   etwas zu ändern. Der nächste versucht es neu.
 * - Fehlen auffällig viele Konten auf einmal, löscht der Lauf nichts, auch bei
 *   belegten Löschungen. Dann entscheidet der Betrieb (docs/betrieb/RUNBOOKS.md, R6).
 *
 * Alles davon steht im Protokoll und geht an den Fehlerbericht, nie mit der
 * Person (`sub`). Mehrere Instanzen stören nicht: Beenden ist idempotent.
 *
 * Dasselbe für die Konten in den drei Apps macht `app-abgleich.ts`.
 */

/** Vier Anläufe am Tag: Auch nach einer Störung ist eine verpasste Löschung binnen eines Tages nachgeholt. */
export const ABGLEICH_ABSTAND_MS = 6 * 60 * 60 * 1000;

/** Mehr fehlende Konten in einem Lauf gelten als auffällig. */
export const HOECHSTENS_FEHLEND = 5;

/**
 * Auffällig viele: mehr als {@link HOECHSTENS_FEHLEND} oder, ab zweien, mehr als
 * die Hälfte aller geprüften. Ein einzelnes fehlendes Konto ist der Normalfall,
 * auch wenn es das einzige Mitglied überhaupt ist.
 */
export function auffaelligViele(fehlend: number, geprueft: number): boolean {
  return fehlend > HOECHSTENS_FEHLEND || (fehlend > 1 && fehlend * 2 > geprueft);
}

/** Warum ein Lauf nichts geändert hat. */
export type Abbruch = { grund: KontoUnklar['grund'] | 'auffällig viele'; status?: number };

export type AbgleichErgebnis = {
  /** Konten mit Mitgliedschaft oder Angebotsanfrage, die eine klare Antwort bekamen. */
  geprueft: number;
  /** Davon belegt gelöscht. */
  geloescht: number;
  /** Davon nicht gefunden, aber ohne Beleg; für sie ändert sich nichts. */
  ohneBeleg: number;
  /** Beendete Mitgliedschaften. */
  beendet: number;
  /** Organisationen, die seitdem keinen Admin mehr haben. */
  ohneAdmin: string[];
  /** Was dabei schiefging; dort bleibt alles bis zum nächsten Lauf. */
  fehler: unknown[];
  /** Warum der Lauf nichts geändert hat; `null`, wenn er durchlief. */
  abbruch: Abbruch | null;
};

/** Ein Abgleich: erst alle Konten nachschlagen, dann die belegt gelöschten beenden. */
export async function kontoAbgleich(
  db: PrismaClient,
  auskunft: (sub: string) => Promise<KontoBefund>,
): Promise<AbgleichErgebnis> {
  const ergebnis: AbgleichErgebnis = {
    geprueft: 0,
    geloescht: 0,
    ohneBeleg: 0,
    beendet: 0,
    ohneAdmin: [],
    fehler: [],
    abbruch: null,
  };
  const [mitglieder, anfragende] = await Promise.all([
    db.membership.findMany({ distinct: ['sub'], select: { sub: true } }),
    // Leer ist die Kennung, wenn die Person schon entfernt ist.
    db.offerRequest.findMany({
      where: { requestedBySub: { not: '' } },
      distinct: ['requestedBySub'],
      select: { requestedBySub: true },
    }),
  ]);
  const personen = [...new Set([...mitglieder.map((m) => m.sub), ...anfragende.map((a) => a.requestedBySub)])].sort();

  const geloescht: { sub: string; um: Date }[] = [];
  try {
    for (const sub of personen) {
      const befund = await auskunft(sub);
      ergebnis.geprueft += 1;
      if (befund.art === 'geloescht') geloescht.push({ sub, um: befund.um });
      else if (befund.art === 'ohne-beleg') ergebnis.ohneBeleg += 1;
    }
  } catch (fehler) {
    if (!(fehler instanceof KontoUnklar)) throw fehler;
    ergebnis.geloescht = geloescht.length;
    ergebnis.abbruch = { grund: fehler.grund, ...mitStatus(fehler) };
    return ergebnis;
  }
  ergebnis.geloescht = geloescht.length;

  if (auffaelligViele(geloescht.length + ergebnis.ohneBeleg, ergebnis.geprueft)) {
    ergebnis.abbruch = { grund: 'auffällig viele' };
    return ergebnis;
  }

  for (const { sub, um } of geloescht) {
    try {
      // Zuerst die Sitzungen: Ohne Mitgliedschaft und Anfrage fände der nächste Lauf die Person nicht mehr.
      await sperreEintragen(db, sub, um);
      const ende = await beendeMitgliedschaften(db, sub);
      ergebnis.beendet += ende.beendet;
      ergebnis.ohneAdmin.push(...ende.ohneAdmin);
      ergebnis.fehler.push(...ende.fehler);
    } catch (fehler) {
      ergebnis.fehler.push(fehler);
    }
  }
  return ergebnis;
}

export const fehlerart = (fehler: unknown) => (fehler instanceof Error ? fehler.name : 'unbekannt');

/** Der HTTP-Status als Feld, wenn es einen gab. */
export const mitStatus = ({ status }: { status?: number | undefined }) => (status === undefined ? {} : { status });

/** Meldet an den Fehlerbericht (`sendeFehler`). */
export type Melder = (angaben: Fehlerangaben) => Promise<unknown>;

/** Schreibt eine Zeile ins Protokoll und meldet sie an den Fehlerbericht. */
export function meldeAbgleich(melden: Melder) {
  return async (stufe: Stufe, meldung: string, felder: Record<string, unknown>, grund?: string): Promise<void> => {
    protokoll('hub-konto-abgleich', stufe, meldung, felder);
    // Nur feste Texte ohne Person; gleiche Ursachen fasst Sentry zu einer Meldung zusammen.
    await melden({
      quelle: 'server',
      typ: 'KontoAbgleich',
      meldung: grund ? `${meldung} (${grund})` : meldung,
      route: 'konto-abgleich',
      art: 'zeitplan',
    }).catch(() => undefined);
  };
}

/**
 * Ein Lauf: gleicht ab, protokolliert das Ergebnis und meldet, was der Betrieb
 * wissen muss. Ein Fehler beendet nur diesen Lauf, nie den Prozess.
 */
export function abgleichLauf(
  db: PrismaClient,
  auskunft: (sub: string) => Promise<KontoBefund>,
  melden: Melder,
): () => Promise<void> {
  const melde = meldeAbgleich(melden);
  return async () => {
    try {
      const e = await kontoAbgleich(db, auskunft);
      const zahlen = { geprueft: e.geprueft, geloescht: e.geloescht, ohneBeleg: e.ohneBeleg };
      if (e.abbruch) {
        const { grund, status } = e.abbruch;
        await melde(
          'error',
          'Konto-Abgleich abgebrochen, nichts gelöscht',
          { grund, ...mitStatus({ status }), ...zahlen },
          grund,
        );
        return;
      }
      protokoll('hub-konto-abgleich', 'info', 'Konto-Abgleich', { ...zahlen, mitgliedschaften: e.beendet });
      for (const organisationId of e.ohneAdmin) {
        protokoll('hub-konto-abgleich', 'warn', 'Organisation ohne Admin', { grund: 'Konto gelöscht', organisationId });
      }
      if (e.ohneBeleg > 0) {
        await melde('warn', 'Person ohne Konto, Löschung nicht belegt', { anzahl: e.ohneBeleg });
      }
      for (const fehler of e.fehler) {
        await melde('error', 'Gelöschtes Konto nicht bereinigt', { errorType: fehlerart(fehler) });
      }
    } catch (fehler) {
      await melde('error', 'Konto-Abgleich gescheitert', { errorType: fehlerart(fehler) });
    }
  };
}

declare global {
  var lernpfadeKontoAbgleich: (() => void) | undefined;
}

/**
 * Die Auskunft des Kontos mit dem Dienstkonto des Hubs. `null`, wenn es nicht
 * eingerichtet ist; das steht dann unter `name` im Protokoll.
 */
export function auskunftDesHubs(name: string): ((sub: string) => Promise<KontoBefund>) | null {
  let aussteller: string | undefined;
  try {
    aussteller = dienstkontoEingerichtet() ? hubKonto()?.aussteller : undefined;
  } catch (fehler) {
    // Eine halbe Konfiguration meldet die Anmeldung; hier darf sie den Start nicht verhindern.
    protokoll('hub-konto-abgleich', 'error', `${name} nicht gestartet`, { errorType: fehlerart(fehler) });
    return null;
  }
  if (!aussteller) {
    protokoll('hub-konto-abgleich', 'info', `${name} aus: kein Dienstkonto`);
    return null;
  }
  return kontoAuskunft({ aussteller, token: () => kontotoken(), fetchImpl: (a, init) => fetch(a, init) });
}

/**
 * Startet den Abgleich einmal je Prozess, nur mit Datenbank und Dienstkonto.
 * Aufgerufen aus `register()` in `src/instrumentation.ts`.
 */
export function starteKontoAbgleich(melden: Melder): void {
  if (globalThis.lernpfadeKontoAbgleich) return;
  const db = datenbank();
  if (!db) return;
  const auskunft = auskunftDesHubs('Konto-Abgleich');
  if (!auskunft) return;
  globalThis.lernpfadeKontoAbgleich = planeRegelmaessig(abgleichLauf(db, auskunft, melden), ABGLEICH_ABSTAND_MS);
}
