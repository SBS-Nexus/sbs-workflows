import 'server-only';

/**
 * Gibt es ein Konto beim gemeinsamen Konto noch? Grundlage des Abgleichs in
 * `konto-abgleich.ts`, der Mitgliedschaften endgültig löscht. Darum zählt nur
 * ein Beleg aus zwei Quellen:
 *
 * 1. `GET /v2/users/{id}` antwortet mit genau der Kennung „Konto nicht
 *    gefunden“ und
 * 2. das jüngste Ereignis der Person in der Historie des Kontos ist
 *    `user.removed` (`POST /management/v1/users/{id}/changes/_search`, liest
 *    den Ereignisspeicher selbst und nicht die daraus gebauten Tabellen).
 *
 * Ein 404 allein beweist nichts. In ZITADEL v4.20.5 kommt er auch, wenn
 * - das Dienstkonto keine Rolle hat („membership not found“, AUTHZ-cdgFk), und
 *   zwar gerade für Konten, die es gibt (`internal/api/authz/permissions.go`),
 * - die Datenbank des Kontos bei der Abfrage scheitert: `scanUser` macht aus
 *   jedem Fehler „nicht gefunden“ (`internal/query/user.go`),
 * - der Aufruf bei einer unbekannten Instanz landet.
 *
 * Alles, was weder Beleg noch klares „gibt es“ ist, wirft {@link KontoUnklar}.
 * Meldungen und Gründe nennen nie die Person (`sub`).
 */

export type KontoBefund =
  | { art: 'vorhanden' }
  /** Belegt gelöscht, `um` ist der Zeitpunkt des Ereignisses beim Konto. */
  | { art: 'geloescht'; um: Date }
  /** Nicht gefunden und ohne jede Historie: nie hier angelegt oder nach einer Wiederherstellung verloren. */
  | { art: 'ohne-beleg' };

export type UnklarerGrund =
  | 'Dienstkonto'
  | 'Berechtigung'
  | 'nicht erreichbar'
  | 'Zeitüberschreitung'
  | 'unerwartete Antwort'
  | 'Widerspruch';

/** Das Konto hat keine eindeutige Antwort gegeben; daraus folgt nichts über die Person. */
export class KontoUnklar extends Error {
  readonly grund: UnklarerGrund;
  /** HTTP-Status, wenn es eine Antwort gab. */
  readonly status: number | undefined;
  constructor(grund: UnklarerGrund, status?: number) {
    super(`Konto-Auskunft unklar: ${grund}`);
    this.name = 'KontoUnklar';
    this.grund = grund;
    this.status = status;
  }
}

/** Kennung von „Konto nicht gefunden“ (`scanUser` in `internal/query/user.go`). */
const NICHT_GEFUNDEN = 'QUERY-Dfbg2';
const ENTFERNT = 'EventTypes.user.removed';

export const AUSKUNFT_ZEITLIMIT_MS = 10_000;

export interface AuskunftZugang {
  /** Adresse des gemeinsamen Kontos. */
  aussteller: string;
  /** Token mit der Zielgruppe des Kontos (`kontotoken` in `../organisation/dienstkonto.ts`). */
  token: () => Promise<string | null>;
  fetchImpl: (adresse: string, init: RequestInit) => Promise<Response>;
  zeitlimitMs?: number;
}

type Objekt = Record<string, unknown>;
const objekt = (wert: unknown): Objekt =>
  typeof wert === 'object' && wert !== null && !Array.isArray(wert) ? (wert as Objekt) : {};

/** Kennung eines ZITADEL-Fehlers (`details[].id`, etwa `QUERY-Dfbg2`). */
function fehlerKennung(koerper: Objekt): string | null {
  const details = Array.isArray(koerper.details) ? koerper.details : [];
  for (const eintrag of details) {
    const { id } = objekt(eintrag);
    if (typeof id === 'string' && id) return id;
  }
  return null;
}

/** Baut die Auskunft: eine Kennung (`sub`) hinein, ein Befund heraus, oder {@link KontoUnklar}. */
export function kontoAuskunft(zugang: AuskunftZugang): (sub: string) => Promise<KontoBefund> {
  const frage = async (pfad: string, koerper?: unknown): Promise<{ status: number; inhalt: Objekt }> => {
    const token = await zugang.token().catch(() => null);
    if (!token) throw new KontoUnklar('Dienstkonto');
    try {
      const antwort = await zugang.fetchImpl(new URL(pfad, zugang.aussteller).toString(), {
        method: koerper === undefined ? 'GET' : 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
          ...(koerper === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(koerper === undefined ? {} : { body: JSON.stringify(koerper) }),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(zugang.zeitlimitMs ?? AUSKUNFT_ZEITLIMIT_MS),
      });
      const text = await antwort.text();
      let inhalt: unknown;
      try {
        inhalt = JSON.parse(text);
      } catch {
        // Kein JSON (etwa eine Fehlerseite des Proxys): Der Status allein sagt nichts.
        throw new KontoUnklar('unerwartete Antwort', antwort.status);
      }
      return { status: antwort.status, inhalt: objekt(inhalt) };
    } catch (fehler) {
      if (fehler instanceof KontoUnklar) throw fehler;
      const zuSpaet = fehler instanceof Error && (fehler.name === 'TimeoutError' || fehler.name === 'AbortError');
      throw new KontoUnklar(zuSpaet ? 'Zeitüberschreitung' : 'nicht erreichbar');
    }
  };

  /** Alles außer 200 und dem erwarteten „nicht gefunden“. */
  const unklar = ({ status, inhalt }: { status: number; inhalt: Objekt }): KontoUnklar => {
    const verweigert = status === 401 || status === 403 || /^AUTHZ?-/.test(fehlerKennung(inhalt) ?? '');
    return new KontoUnklar(verweigert ? 'Berechtigung' : 'unerwartete Antwort', status);
  };

  return async (sub) => {
    const person = encodeURIComponent(sub);
    const konto = await frage(`/v2/users/${person}`);
    if (konto.status === 200) {
      if (objekt(konto.inhalt.user).userId !== sub) throw new KontoUnklar('unerwartete Antwort', 200);
      return { art: 'vorhanden' };
    }
    if (konto.status !== 404 || fehlerKennung(konto.inhalt) !== NICHT_GEFUNDEN) throw unklar(konto);

    // Absteigend ist die Voreinstellung; das erste Ereignis ist das jüngste.
    const historie = await frage(`/management/v1/users/${person}/changes/_search`, { query: { limit: 1 } });
    if (historie.status !== 200) throw unklar(historie);
    // Ein leeres Ergebnis lässt ZITADEL ganz weg.
    const ereignisse = historie.inhalt.result ?? [];
    if (!Array.isArray(ereignisse)) throw new KontoUnklar('unerwartete Antwort', 200);
    if (ereignisse.length === 0) return { art: 'ohne-beleg' };

    const juengstes = objekt(ereignisse[0]);
    // Die Person hat eine Historie, aber keine Löschung: Die erste Antwort war falsch.
    if (objekt(juengstes.eventType).key !== ENTFERNT) throw new KontoUnklar('Widerspruch');
    const um = new Date(typeof juengstes.changeDate === 'string' ? juengstes.changeDate : Number.NaN);
    if (Number.isNaN(um.getTime())) throw new KontoUnklar('unerwartete Antwort', 200);
    return { art: 'geloescht', um };
  };
}
