import 'server-only';
import { normalizeSourceBaseUrl } from '../../domain/review/fetch-source.ts';
import { TEAM_SOURCES, type TeamSourceName } from '../../domain/team/contract.ts';
import { REVIEW_SOURCE_APP_URLS } from '../../lib/catalog.ts';
import { diensttoken } from '../organisation/dienstkonto.ts';
import {
  ABGLEICH_ABSTAND_MS,
  auffaelligViele,
  auskunftDesHubs,
  fehlerart,
  meldeAbgleich,
  mitStatus,
  type Abbruch,
  type Melder,
} from './konto-abgleich.ts';
import { KontoUnklar, type KontoBefund } from './konto-auskunft.ts';
import { protokoll } from './protokoll.ts';
import { planeRegelmaessig } from './vermerk-zeitplan.ts';

/**
 * Holt verpasste Löschungen in AIPfad, PythonPfad und SQLPfad nach (E05B). Auch
 * sie erfahren von ZITADEL genau einmal, dass ein Konto gelöscht wurde. Der Hub
 * kennt nur Personen mit Mitgliedschaft; darum nennt ihm jede App die Kennungen
 * ihrer verbundenen Personen. Er schlägt sie beim Konto nach und meldet der App
 * die belegt gelöschten. Vormerken und die Frist von 14 Tagen sind Sache der App
 * (docs/learning-auth/route-konto-abgleich.ts).
 *
 * Der Lauf liegt beim Hub, damit nur ein Dienst alle Konten lesen darf. Er hält
 * sich an die Regeln des Abgleichs der Mitgliedschaften (`konto-abgleich.ts`):
 * - Nur eine belegte Löschung zählt.
 * - Erst alle fragen, dann melden. Eine unklare Antwort des Kontos beendet den
 *   Lauf ohne Änderung.
 * - Fehlen auffällig viele Konten, über alle Apps zusammen, meldet er nichts.
 *
 * Antwortet eine App nicht, betrifft das nur sie. Die Kennungen bleiben im
 * Speicher des Laufs und stehen weder im Protokoll noch im Fehlerbericht.
 */

export const APP_ABGLEICH_PFAD = '/auth/konto-abgleich';
/** Version, die beide Seiten sprechen (`VERSION` in der Route der Apps). */
const VERSION = 1;
/** Hier wartet niemand auf die Antwort, aber eine App kann gerade erst starten. */
export const APP_ZEITLIMIT_MS = 30_000;
const KENNUNG = /^[A-Za-z0-9_-]{1,200}$/;

/** Eine App hat nicht wie vereinbart geantwortet. Nennt nie eine Person. */
export class AppUnklar extends Error {
  readonly grund: 'Dienstkonto' | 'nicht erreichbar' | 'Zeitüberschreitung' | 'unerwartete Antwort';
  /** HTTP-Status, wenn es eine Antwort gab. */
  readonly status: number | undefined;
  constructor(grund: AppUnklar['grund'], status?: number) {
    super(`App unklar: ${grund}`);
    this.name = 'AppUnklar';
    this.grund = grund;
    this.status = status;
  }
}

/** Was der Abgleich von einer App braucht. Beides wirft {@link AppUnklar}. */
export interface AppZugang {
  app: TeamSourceName;
  /** Kennungen der verbundenen, noch nicht vorgemerkten Personen. */
  kennungen: () => Promise<string[]>;
  /** Merkt die Personen vor; gibt zurück, wie viele es noch nicht waren. */
  vormerken: (subs: readonly string[]) => Promise<number>;
}

/** Der Weg zu einer App: ihre Adresse und das Diensttoken, nie das Token für das Konto. */
export function appZugang(
  app: TeamSourceName,
  basis: string,
  abhaengig: {
    token: () => Promise<string | null>;
    fetchImpl: (adresse: string, init: RequestInit) => Promise<Response>;
    zeitlimitMs?: number;
  },
): AppZugang {
  const rufe = async (koerper?: unknown): Promise<Record<string, unknown>> => {
    const token = await abhaengig.token().catch(() => null);
    if (!token) throw new AppUnklar('Dienstkonto');
    let status: number | undefined;
    try {
      const antwort = await abhaengig.fetchImpl(new URL(APP_ABGLEICH_PFAD, basis).toString(), {
        method: koerper === undefined ? 'GET' : 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
          ...(koerper === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(koerper === undefined ? {} : { body: JSON.stringify(koerper) }),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(abhaengig.zeitlimitMs ?? APP_ZEITLIMIT_MS),
      });
      status = antwort.status;
      const inhalt: unknown = status === 200 ? await antwort.json() : null;
      if (typeof inhalt === 'object' && inhalt !== null && 'schemaVersion' in inhalt && inhalt.schemaVersion === VERSION) {
        return inhalt as Record<string, unknown>;
      }
    } catch (fehler) {
      const zuSpaet = fehler instanceof Error && (fehler.name === 'TimeoutError' || fehler.name === 'AbortError');
      if (zuSpaet) throw new AppUnklar('Zeitüberschreitung');
      // Ohne Status kam nie eine Antwort; mit Status war ihr Inhalt kein JSON.
      if (status === undefined) throw new AppUnklar('nicht erreichbar');
    }
    throw new AppUnklar('unerwartete Antwort', status);
  };

  return {
    app,
    kennungen: async () => {
      const { kennungen } = await rufe();
      if (!Array.isArray(kennungen) || !kennungen.every((k) => typeof k === 'string' && KENNUNG.test(k))) {
        throw new AppUnklar('unerwartete Antwort', 200);
      }
      return kennungen as string[];
    },
    vormerken: async (subs) => {
      const { vorgemerkt } = await rufe({ schemaVersion: VERSION, geloescht: subs });
      if (typeof vorgemerkt !== 'number') throw new AppUnklar('unerwartete Antwort', 200);
      return vorgemerkt;
    },
  };
}

export type AppAbgleichErgebnis = {
  /** Verschiedene Konten, die eine klare Antwort bekamen, über alle Apps. */
  geprueft: number;
  /** Davon belegt gelöscht. */
  geloescht: number;
  /** Davon nicht gefunden, aber ohne Beleg; sie werden nicht vorgemerkt. */
  ohneBeleg: number;
  /** Neu vorgemerkt, je App, die etwas zu tun hatte. */
  vorgemerkt: Partial<Record<TeamSourceName, number>>;
  /** Apps, die nicht wie vereinbart geantwortet haben; der nächste Lauf versucht es neu. */
  fehler: { app: TeamSourceName; fehler: unknown }[];
  /** Warum der Lauf niemanden gemeldet hat; `null`, wenn er durchlief. */
  abbruch: Abbruch | null;
};

/** Ein Abgleich: Kennungen aller Apps holen, jede einmal nachschlagen, dann je App melden. */
export async function appAbgleich(
  apps: readonly AppZugang[],
  auskunft: (sub: string) => Promise<KontoBefund>,
): Promise<AppAbgleichErgebnis> {
  const ergebnis: AppAbgleichErgebnis = {
    geprueft: 0,
    geloescht: 0,
    ohneBeleg: 0,
    vorgemerkt: {},
    fehler: [],
    abbruch: null,
  };

  const listen: { zugang: AppZugang; kennungen: string[] }[] = [];
  for (const zugang of apps) {
    try {
      listen.push({ zugang, kennungen: await zugang.kennungen() });
    } catch (fehler) {
      ergebnis.fehler.push({ app: zugang.app, fehler });
    }
  }

  const geloescht = new Set<string>();
  try {
    // Wer mehrere Apps nutzt, wird einmal nachgeschlagen und zählt einmal.
    for (const sub of new Set(listen.flatMap((l) => l.kennungen))) {
      const befund = await auskunft(sub);
      ergebnis.geprueft += 1;
      if (befund.art === 'geloescht') geloescht.add(sub);
      else if (befund.art === 'ohne-beleg') ergebnis.ohneBeleg += 1;
    }
  } catch (fehler) {
    if (!(fehler instanceof KontoUnklar)) throw fehler;
    ergebnis.abbruch = { grund: fehler.grund, ...mitStatus(fehler) };
  }
  ergebnis.geloescht = geloescht.size;
  if (!ergebnis.abbruch && auffaelligViele(geloescht.size + ergebnis.ohneBeleg, ergebnis.geprueft)) {
    ergebnis.abbruch = { grund: 'auffällig viele' };
  }
  if (ergebnis.abbruch) return ergebnis;

  for (const { zugang, kennungen } of listen) {
    const weg = kennungen.filter((sub) => geloescht.has(sub));
    if (weg.length === 0) continue;
    try {
      ergebnis.vorgemerkt[zugang.app] = await zugang.vormerken(weg);
    } catch (fehler) {
      ergebnis.fehler.push({ app: zugang.app, fehler });
    }
  }
  return ergebnis;
}

/** Ein Lauf: gleicht ab, protokolliert und meldet. Ein Fehler beendet nur diesen Lauf. */
export function appAbgleichLauf(
  apps: readonly AppZugang[],
  auskunft: (sub: string) => Promise<KontoBefund>,
  melden: Melder,
): () => Promise<void> {
  const melde = meldeAbgleich(melden);
  return async () => {
    try {
      const e = await appAbgleich(apps, auskunft);
      const zahlen = { geprueft: e.geprueft, geloescht: e.geloescht, ohneBeleg: e.ohneBeleg };
      for (const { app, fehler } of e.fehler) {
        const grund = fehler instanceof AppUnklar ? fehler.grund : fehlerart(fehler);
        const status = fehler instanceof AppUnklar ? mitStatus(fehler) : {};
        await melde('error', 'App-Abgleich, App ausgelassen', { app, grund, ...status }, `${app}, ${grund}`);
      }
      if (e.abbruch) {
        const { grund } = e.abbruch;
        const felder = { grund, ...mitStatus(e.abbruch), ...zahlen };
        await melde('error', 'App-Abgleich abgebrochen, niemand vorgemerkt', felder, grund);
        return;
      }
      protokoll('hub-konto-abgleich', 'info', 'App-Abgleich', { ...zahlen, vorgemerkt: e.vorgemerkt });
      if (e.ohneBeleg > 0) {
        await melde('warn', 'App-Konto ohne gemeinsames Konto, Löschung nicht belegt', { anzahl: e.ohneBeleg });
      }
    } catch (fehler) {
      await melde('error', 'App-Abgleich gescheitert', { errorType: fehlerart(fehler) });
    }
  };
}

/** Die Apps mit Adresse im Katalog, erreicht mit dem Diensttoken. */
export function eingerichteteApps(): AppZugang[] {
  return TEAM_SOURCES.flatMap((app) => {
    const basis = normalizeSourceBaseUrl(REVIEW_SOURCE_APP_URLS[app]);
    if (!basis) return [];
    return appZugang(app, basis, { token: () => diensttoken(), fetchImpl: (adresse, init) => fetch(adresse, init) });
  });
}

declare global {
  var lernpfadeAppAbgleich: (() => void) | undefined;
}

/**
 * Startet den Abgleich einmal je Prozess, nur mit Dienstkonto und mindestens
 * einer App. Aufgerufen aus `register()` in `src/instrumentation.ts`.
 */
export function starteAppAbgleich(melden: Melder): void {
  if (globalThis.lernpfadeAppAbgleich) return;
  const apps = eingerichteteApps();
  if (apps.length === 0) return;
  const auskunft = auskunftDesHubs('App-Abgleich');
  if (!auskunft) return;
  globalThis.lernpfadeAppAbgleich = planeRegelmaessig(appAbgleichLauf(apps, auskunft, melden), ABGLEICH_ABSTAND_MS);
}
