/**
 * E5.2 — Vertrag der Team-Quelle, Seite des Hubs (docs/E5-PLAN.md).
 *
 * Gegenstück zu `src/server/platform/team-source-http.ts` in den Apps
 * (scripts/check-platform-sources.mjs vergleicht Version und Quellnamen).
 * Streng geprüft: Eine Antwort mit fremden Feldern, Summen unter drei
 * Personen oder Einzelwerten für nicht benannte Personen gilt als ungültig
 * und wird nicht angezeigt. Lieber „nicht verfügbar“ als eine Datenpanne.
 */

export const TEAM_SOURCES = ['python', 'sql', 'ai'] as const;
export type TeamSourceName = (typeof TEAM_SOURCES)[number];

/**
 * Neueste Version, die die drei Apps beantworten (scripts/check-platform-sources.mjs
 * vergleicht sie mit den Adaptern). Der Hub nimmt Antworten in 1 und 2 an;
 * E5.7 hebt diese Zahl auf 2, sobald die Apps 2 kennen.
 */
export const TEAM_SOURCE_SCHEMA_VERSION = 1;
/**
 * Version, in der der Hub anfragt. Eine App antwortet in der Version der
 * Anfrage; der Hub fragt erst in 2 an, wenn alle drei Apps 2 kennen (E5.7,
 * Schritt C).
 */
export const TEAM_ANFRAGE_VERSION: 1 | 2 = 1;
const MODUL_SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const SUMMEN_AB = 3;
const MAX_ZAHL = 1_000_000;

export type TeamSummen = {
  personen: number;
  aktiv: number;
  lektionen: { abgeschlossen: number; jePerson: number };
  wiederholungenFaellig: number;
  /** Ab Version 2: abgeschlossene Lektionen je Modul, über alle Personen. */
  module?: Array<{ slug: string; abgeschlossen: number }>;
};

export type TeamBenannt = {
  sub: string;
  lektionen: { completed: number; total: number };
  wiederholungenFaellig: number;
  letzteAktivitaet: string | null;
  /** Ab Version 2: Stand je Modul. */
  module?: Array<{ slug: string; completed: number }>;
};

export type KatalogModul = { slug: string; titel: string; lektionen: number };

export type TeamQuelle = {
  source: TeamSourceName;
  generatedAt: string;
  angefragt: number;
  bekannt: number;
  summen: TeamSummen | null;
  benannt: TeamBenannt[];
  /** Ab Version 2: Module des Kurses; fehlt bei Version 1. */
  katalog?: KatalogModul[];
};

export class TeamQuellenFehler extends Error {
  constructor(meldung: string) {
    super(meldung);
    this.name = 'TeamQuellenFehler';
  }
}

function fehl(meldung: string): never {
  throw new TeamQuellenFehler(meldung);
}

function objekt(wert: unknown, felder: readonly string[], name: string): Record<string, unknown> {
  if (typeof wert !== 'object' || wert === null || Array.isArray(wert)) fehl(`${name} ist kein Objekt`);
  const o = wert as Record<string, unknown>;
  if (Object.keys(o).sort().join(',') !== [...felder].sort().join(',')) fehl(`${name}: Felder passen nicht`);
  return o;
}

function zahl(wert: unknown, name: string): number {
  if (typeof wert !== 'number' || !Number.isInteger(wert) || wert < 0 || wert > MAX_ZAHL) fehl(`${name} ist keine Anzahl`);
  return wert;
}

const TAG = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Prüft die Antwort einer App gegen das, was der Hub angefragt hat:
 * `benanntErlaubt` sind die `sub` mit Einwilligung, `angefragt` die Anzahl.
 */
export function pruefeTeamQuelle(
  koerper: unknown,
  erwartet: { source: TeamSourceName; angefragt: number; benanntErlaubt: ReadonlySet<string> },
): TeamQuelle {
  const version =
    typeof koerper === 'object' && koerper !== null ? (koerper as Record<string, unknown>).schemaVersion : undefined;
  if (version !== 1 && version !== 2) fehl('fremde Version');
  const v2 = version === 2;
  const o = objekt(
    koerper,
    ['schemaVersion', 'source', 'generatedAt', 'angefragt', 'bekannt', 'summen', 'benannt', ...(v2 ? ['katalog'] : [])],
    'Antwort',
  );
  const katalog = v2 ? pruefeKatalog(o.katalog) : undefined;
  const imKatalog = new Map((katalog ?? []).map((m) => [m.slug, m]));
  if (o.source !== erwartet.source) fehl('fremde Quelle');
  if (typeof o.generatedAt !== 'string' || Number.isNaN(Date.parse(o.generatedAt))) fehl('generatedAt');
  const angefragt = zahl(o.angefragt, 'angefragt');
  const bekannt = zahl(o.bekannt, 'bekannt');
  if (angefragt !== erwartet.angefragt || bekannt > angefragt) fehl('Anzahl passt nicht zur Anfrage');

  let summen: TeamSummen | null = null;
  if (o.summen !== null) {
    const s = objekt(
      o.summen,
      ['personen', 'aktiv', 'lektionen', 'wiederholungenFaellig', ...(v2 ? ['module'] : [])],
      'summen',
    );
    const l = objekt(s.lektionen, ['abgeschlossen', 'jePerson'], 'summen.lektionen');
    summen = {
      personen: zahl(s.personen, 'summen.personen'),
      aktiv: zahl(s.aktiv, 'summen.aktiv'),
      lektionen: { abgeschlossen: zahl(l.abgeschlossen, 'abgeschlossen'), jePerson: zahl(l.jePerson, 'jePerson') },
      wiederholungenFaellig: zahl(s.wiederholungenFaellig, 'summen.wiederholungenFaellig'),
    };
    if (summen.personen !== bekannt || summen.personen < SUMMEN_AB) fehl('Summen unter drei Personen');
    if (summen.aktiv > summen.personen) fehl('mehr Aktive als Personen');
    if (summen.lektionen.abgeschlossen > summen.personen * summen.lektionen.jePerson) fehl('Lektionen');
    if (v2) {
      const personen = summen.personen;
      summen.module = modulListe(s.module, 'summen.module', (m, slug) => {
        const abgeschlossen = zahl(m.abgeschlossen, 'summen.module.abgeschlossen');
        if (abgeschlossen > personen * imKatalog.get(slug)!.lektionen) fehl('Modul: mehr Lektionen als möglich');
        return { slug, abgeschlossen };
      }, ['slug', 'abgeschlossen'], imKatalog);
    }
  }

  if (!Array.isArray(o.benannt) || o.benannt.length > bekannt) fehl('benannt');
  const gesehen = new Set<string>();
  const benannt = o.benannt.map((eintrag, i): TeamBenannt => {
    const b = objekt(
      eintrag,
      ['sub', 'lektionen', 'wiederholungenFaellig', 'letzteAktivitaet', ...(v2 ? ['module'] : [])],
      `benannt[${i}]`,
    );
    if (typeof b.sub !== 'string' || !erwartet.benanntErlaubt.has(b.sub) || gesehen.has(b.sub)) {
      fehl('Einzelwerte für eine Person ohne Einwilligung');
    }
    gesehen.add(b.sub);
    const l = objekt(b.lektionen, ['completed', 'total'], `benannt[${i}].lektionen`);
    const completed = zahl(l.completed, 'completed');
    const total = zahl(l.total, 'total');
    if (completed > total) fehl('mehr Lektionen als vorhanden');
    if (b.letzteAktivitaet !== null && (typeof b.letzteAktivitaet !== 'string' || !TAG.test(b.letzteAktivitaet))) {
      fehl('letzte Aktivität ist kein Tag');
    }
    const module = v2
      ? modulListe(b.module, `benannt[${i}].module`, (m, slug) => {
          const fertig = zahl(m.completed, 'module.completed');
          if (fertig > imKatalog.get(slug)!.lektionen) fehl('Modul: mehr Lektionen als vorhanden');
          return { slug, completed: fertig };
        }, ['slug', 'completed'], imKatalog)
      : undefined;
    return {
      sub: b.sub,
      lektionen: { completed, total },
      wiederholungenFaellig: zahl(b.wiederholungenFaellig, 'wiederholungenFaellig'),
      letzteAktivitaet: b.letzteAktivitaet as string | null,
      ...(module ? { module } : {}),
    };
  });

  return {
    source: erwartet.source,
    generatedAt: o.generatedAt,
    angefragt,
    bekannt,
    summen,
    benannt,
    ...(katalog ? { katalog } : {}),
  };
}

/** Katalog: höchstens 50 Module, eindeutige Kennungen, Titel 1–200 Zeichen ohne Steuerzeichen. */
function pruefeKatalog(wert: unknown): KatalogModul[] {
  if (!Array.isArray(wert) || wert.length > 50) fehl('katalog');
  const gesehen = new Set<string>();
  return wert.map((eintrag, i) => {
    const m = objekt(eintrag, ['slug', 'titel', 'lektionen'], `katalog[${i}]`);
    if (typeof m.slug !== 'string' || !MODUL_SLUG.test(m.slug) || gesehen.has(m.slug)) fehl('katalog.slug');
    gesehen.add(m.slug);
    // eslint-disable-next-line no-control-regex
    if (typeof m.titel !== 'string' || m.titel.length < 1 || m.titel.length > 200 || /[\u0000-\u001f]/.test(m.titel)) {
      fehl('katalog.titel');
    }
    return { slug: m.slug, titel: m.titel, lektionen: zahl(m.lektionen, 'katalog.lektionen') };
  });
}

/** Liste je Modul: nur Module aus dem Katalog, jedes höchstens einmal. */
function modulListe<T>(
  wert: unknown,
  name: string,
  lies: (m: Record<string, unknown>, slug: string) => T,
  felder: readonly string[],
  imKatalog: ReadonlyMap<string, KatalogModul>,
): T[] {
  if (!Array.isArray(wert) || wert.length > imKatalog.size) fehl(name);
  const gesehen = new Set<string>();
  return wert.map((eintrag, i) => {
    const m = objekt(eintrag, felder, `${name}[${i}]`);
    if (typeof m.slug !== 'string' || !imKatalog.has(m.slug) || gesehen.has(m.slug)) fehl(`${name}: fremdes Modul`);
    gesehen.add(m.slug);
    return lies(m, m.slug);
  });
}
