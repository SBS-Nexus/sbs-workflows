/**
 * E5.2 — Team-Quelle für die Lernpfade-Plattform (docs/E5-PLAN.md).
 *
 * Diese Datei ist in PythonPfad, SQLPfad und AIPfad wortgleich
 * (scripts/check-platform-sources.mjs). Sie ist die HTTP-Grenze und der
 * Vertrag: Die Plattform schickt die Mitglieder eines Teams (`sub` aus dem
 * gemeinsamen Konto) und je Person, ob sie ihren Stand namentlich zeigt. Die
 * App rechnet selbst zusammen und gibt heraus:
 *
 *  - Summen nur, wenn die App mindestens drei der Personen kennt; sonst wären
 *    es Aussagen über Einzelne.
 *  - Einzelwerte nur für Personen, die die Plattform als „benannt“ meldet:
 *    Lektionen, fällige Wiederholungen und der Tag der letzten Aktivität.
 *  - Nie Versuche, Zeiten, Fehlermeldungen, Code oder Kompetenzwerte.
 *
 * Nur POST mit dem Diensttoken der Plattform (`istPlattformDienst`); ein
 * Personentoken oder eine Sitzung öffnet nichts. Keine CORS-Freigabe: Der
 * Aufruf kommt nur vom Server der Plattform.
 *
 * Version 2 (E5.7, Modulziele im Lernplan): Die Antwort trägt zusätzlich den
 * Katalog der Module (Kennung, Titel, Lektionen – öffentliche Kursdaten),
 * in den Summen die abgeschlossenen Lektionen je Modul und je benannter
 * Person den Stand je Modul. Eine Anfrage in Version 1 bekommt weiter genau
 * die Antwort von Version 1; so kann die Plattform zuerst ausgerollt werden.
 */

import type { PlatformProgressSource } from './progress-source-http';

export type PlatformTeamSourceName = 'python' | 'sql' | 'ai';

export const TEAM_SOURCE_SCHEMA_VERSION = 2;
/** Versionen, in denen die Plattform anfragen darf. */
const ANFRAGE_VERSIONEN = [1, 2] as const;
type AnfrageVersion = (typeof ANFRAGE_VERSIONEN)[number];
/** Höchstens so viele Personen je Anfrage. */
export const TEAM_SOURCE_MAX_MITGLIEDER = 500;
/** Summen erst ab so vielen Personen, die die App kennt. */
export const TEAM_SOURCE_SUMMEN_AB = 3;
/** Größe des Anfragekörpers in Bytes. */
const MAX_KOERPER = 64 * 1024;

export type TeamAnfrage = {
  schemaVersion: AnfrageVersion;
  mitglieder: Array<{ sub: string; benannt: boolean }>;
};

/** Ein Modul des Kurses, wie die Plattform es zur Auswahl zeigt. */
export type KatalogModul = { slug: string; titel: string; lektionen: number };

export type TeamSummen = {
  /** Personen, die die App kennt (dort schon über das Konto angemeldet). */
  personen: number;
  /** Davon mit Lernaktivität. */
  aktiv: number;
  lektionen: { abgeschlossen: number; jePerson: number };
  wiederholungenFaellig: number;
};

export type TeamBenannt = {
  sub: string;
  lektionen: { completed: number; total: number };
  wiederholungenFaellig: number;
  /** Tag der letzten Aktivität (Europe/Berlin), ohne Uhrzeit. */
  letzteAktivitaet: string | null;
};

export type PlatformTeamSourceV1 = {
  schemaVersion: 1;
  source: PlatformTeamSourceName;
  generatedAt: string;
  angefragt: number;
  bekannt: number;
  summen: TeamSummen | null;
  benannt: TeamBenannt[];
};

export type PlatformTeamSource = {
  schemaVersion: typeof TEAM_SOURCE_SCHEMA_VERSION;
  source: PlatformTeamSourceName;
  generatedAt: string;
  angefragt: number;
  bekannt: number;
  katalog: KatalogModul[];
  summen: (TeamSummen & { module: Array<{ slug: string; abgeschlossen: number }> }) | null;
  benannt: Array<TeamBenannt & { module: Array<{ slug: string; completed: number }> }>;
};

const SUB = /^[A-Za-z0-9_-]{1,200}$/;

/** Streng: genau diese Felder, eindeutige `sub`, höchstens 500 Personen. */
export function parseTeamAnfrage(koerper: unknown): TeamAnfrage | null {
  if (typeof koerper !== 'object' || koerper === null || Array.isArray(koerper)) return null;
  const k = koerper as Record<string, unknown>;
  if (Object.keys(k).sort().join(',') !== 'mitglieder,schemaVersion') return null;
  const version = ANFRAGE_VERSIONEN.find((v) => v === k.schemaVersion);
  if (version === undefined || !Array.isArray(k.mitglieder)) return null;
  if (k.mitglieder.length > TEAM_SOURCE_MAX_MITGLIEDER) return null;
  const gesehen = new Set<string>();
  const mitglieder: TeamAnfrage['mitglieder'] = [];
  for (const m of k.mitglieder as unknown[]) {
    if (typeof m !== 'object' || m === null || Array.isArray(m)) return null;
    const e = m as Record<string, unknown>;
    if (Object.keys(e).sort().join(',') !== 'benannt,sub') return null;
    if (typeof e.sub !== 'string' || !SUB.test(e.sub) || typeof e.benannt !== 'boolean')
      return null;
    if (gesehen.has(e.sub)) return null;
    gesehen.add(e.sub);
    mitglieder.push({ sub: e.sub, benannt: e.benannt });
  }
  return { schemaVersion: version, mitglieder };
}

const TAG = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Nur der Tag, nie die Uhrzeit. */
export function tagAus(iso: string | null): string | null {
  if (!iso) return null;
  const datum = new Date(iso);
  return Number.isNaN(datum.getTime()) ? null : TAG.format(datum);
}

const MODUL_SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * Katalog aus den veröffentlichten Lektionen samt Modul: Module in ihrer
 * Reihenfolge, je mit der Zahl veröffentlichter Lektionen. Dasselbe Prädikat
 * wie der Stand je Modul in der Fortschrittsquelle.
 */
export function katalogAus(
  lektionen: ReadonlyArray<{ module: { slug: string; title: string; order: number } }>,
): KatalogModul[] {
  const je = new Map<string, { titel: string; order: number; lektionen: number }>();
  for (const { module: m } of lektionen) {
    const e = je.get(m.slug) ?? { titel: m.title, order: m.order, lektionen: 0 };
    e.lektionen += 1;
    je.set(m.slug, e);
  }
  return [...je.entries()]
    .sort((x, y) => x[1].order - y[1].order || x[0].localeCompare(y[0]))
    .map(([slug, e]) => ({ slug, titel: e.titel, lektionen: e.lektionen }));
}

/** Katalog prüfen: eindeutige Kennungen, Titel ohne Steuerzeichen, höchstens 50 Module. */
export function pruefeKatalog(katalog: readonly KatalogModul[]): KatalogModul[] {
  if (katalog.length > 50) throw new Error('katalog too long');
  const gesehen = new Set<string>();
  return katalog.map((m) => {
    if (!MODUL_SLUG.test(m.slug) || gesehen.has(m.slug)) throw new Error('katalog slug invalid');
    gesehen.add(m.slug);
    const titel = m.titel.trim();
    // eslint-disable-next-line no-control-regex
    if (titel.length < 1 || titel.length > 200 || /[\u0000-\u001f]/.test(titel)) {
      throw new Error('katalog title invalid');
    }
    if (!Number.isSafeInteger(m.lektionen) || m.lektionen < 0) throw new Error('katalog count');
    return { slug: m.slug, titel, lektionen: m.lektionen };
  });
}

/**
 * Antwort in Version 2: wie Version 1, dazu Katalog und Stand je Modul.
 * Module außerhalb des Katalogs werden nicht weitergegeben.
 */
export function buildTeamSource(
  source: PlatformTeamSourceName,
  anfrage: TeamAnfrage,
  staende: ReadonlyMap<string, PlatformProgressSource>,
  now: Date,
  katalog: readonly KatalogModul[],
): PlatformTeamSource {
  const v1 = buildTeamSourceV1(source, anfrage, staende, now);
  const geprueft = pruefeKatalog(katalog);
  const imKatalog = new Set(geprueft.map((m) => m.slug));
  const modulAus = (s: PlatformProgressSource, slug: string): number =>
    s.modules.find((m) => m.slug === slug)?.completed ?? 0;
  const bekannt = anfrage.mitglieder.filter((m) => staende.has(m.sub));
  const alle = bekannt.map((m) => staende.get(m.sub)!);
  return {
    schemaVersion: TEAM_SOURCE_SCHEMA_VERSION,
    source: v1.source,
    generatedAt: v1.generatedAt,
    angefragt: v1.angefragt,
    bekannt: v1.bekannt,
    katalog: geprueft,
    summen: v1.summen
      ? {
          ...v1.summen,
          module: geprueft.map((m) => ({
            slug: m.slug,
            abgeschlossen: alle.reduce((summe, s) => summe + modulAus(s, m.slug), 0),
          })),
        }
      : null,
    benannt: v1.benannt.map((b) => {
      const s = staende.get(b.sub)!;
      return {
        ...b,
        module: s.modules
          .filter((m) => imKatalog.has(m.slug))
          .map((m) => ({ slug: m.slug, completed: m.completed })),
      };
    }),
  };
}

/**
 * Rechnet aus den Ständen der bekannten Personen die Antwort in Version 1.
 * `staende` enthält nur Personen, die die App kennt (über `sub`).
 */
export function buildTeamSourceV1(
  source: PlatformTeamSourceName,
  anfrage: TeamAnfrage,
  staende: ReadonlyMap<string, PlatformProgressSource>,
  now: Date,
): PlatformTeamSourceV1 {
  const bekannt = anfrage.mitglieder.filter((m) => staende.has(m.sub));
  const alle = bekannt.map((m) => staende.get(m.sub)!);
  const summen: TeamSummen | null =
    alle.length >= TEAM_SOURCE_SUMMEN_AB
      ? {
          personen: alle.length,
          aktiv: alle.filter((s) => s.participation.hasActivity).length,
          lektionen: {
            abgeschlossen: alle.reduce((summe, s) => summe + s.lessons.completed, 0),
            jePerson: Math.max(...alle.map((s) => s.lessons.total)),
          },
          wiederholungenFaellig: alle.reduce((summe, s) => summe + s.reviews.due, 0),
        }
      : null;
  return {
    schemaVersion: 1,
    source,
    generatedAt: now.toISOString(),
    angefragt: anfrage.mitglieder.length,
    bekannt: bekannt.length,
    summen,
    benannt: bekannt
      .filter((m) => m.benannt)
      .map((m) => {
        const s = staende.get(m.sub)!;
        return {
          sub: m.sub,
          lektionen: { completed: s.lessons.completed, total: s.lessons.total },
          wiederholungenFaellig: s.reviews.due,
          letzteAktivitaet: tagAus(s.activity.lastActiveAt),
        };
      }),
  };
}

export type TeamSourceHandlerDeps = {
  source: PlatformTeamSourceName;
  /** Prüft das Diensttoken der Plattform. */
  istDienst: (request: Request) => Promise<boolean>;
  /** Stand je bekannter Person, nach `sub`. Unbekannte fehlen in der Map. */
  readTeam: (
    subs: readonly string[],
    query: { now: Date },
  ) => Promise<Map<string, PlatformProgressSource>>;
  /** Module des Kurses in Reihenfolge; nur für Anfragen in Version 2. */
  readKatalog: () => Promise<KatalogModul[]>;
  now?: () => Date;
  onError?: (event: string, error: unknown) => void;
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function handleTeamSourceRequest(
  request: Request,
  deps: TeamSourceHandlerDeps,
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  let erlaubt: boolean;
  try {
    erlaubt = await deps.istDienst(request);
  } catch (error) {
    deps.onError?.('platform_team_source_auth_failed', error);
    return json(500, { error: 'unavailable' });
  }
  if (!erlaubt) return json(401, { error: 'unauthenticated' });

  let anfrage: TeamAnfrage | null = null;
  try {
    const text = await request.text();
    if (text.length > MAX_KOERPER) return json(413, { error: 'too_large' });
    anfrage = parseTeamAnfrage(JSON.parse(text));
  } catch {
    anfrage = null;
  }
  if (!anfrage) return json(400, { error: 'invalid_request' });

  try {
    const now = deps.now ? deps.now() : new Date();
    const staende = await deps.readTeam(
      anfrage.mitglieder.map((m) => m.sub),
      { now },
    );
    if (anfrage.schemaVersion === 1) {
      return json(200, buildTeamSourceV1(deps.source, anfrage, staende, now));
    }
    const katalog = await deps.readKatalog();
    return json(200, buildTeamSource(deps.source, anfrage, staende, now, katalog));
  } catch (error) {
    deps.onError?.('platform_team_source_read_failed', error);
    return json(500, { error: 'unavailable' });
  }
}
