/**
 * Schnellsuche der Lernpfade: Einträge, unscharfe Suche und Reihenfolge.
 *
 * KANONISCH ist `docs/learning-shell/quick-search.ts`. Jede App führt eine
 * bytegleiche Kopie unter `src/lib/quick-search.ts`; geprüft von
 * `scripts/check-learning-shell.mjs`. Reine Daten und Funktionen: kein React,
 * kein Zugriff auf Umgebung oder DOM.
 *
 * Warum eine eigene Umsetzung statt einer Bibliothek: Der Bedarf ist eng
 * umrissen (einige hundert Einträge, Suche im Browser, Treffer sollen
 * hervorgehoben werden), und deutsche Inhalte stellen eine Anforderung, die
 * die verbreiteten Pakete nicht erfüllen – „Schleife" muss auch auf „schleife"
 * und „Ausführen" auch auf „ausfuhren" antworten. Ein zusätzliches Paket im
 * Client-Bundle wäre dafür unverhältnismäßig.
 *
 * Verfahren im Titel: Teilfolgen-Suche mit Bewertung. Jedes Zeichen der
 * Eingabe muss in dieser Reihenfolge im Text vorkommen, muss aber nicht
 * zusammenhängen. Die Bewertung bevorzugt Treffer, die
 *   - am Wortanfang stehen,
 *   - zusammenhängen, am besten die ganze Eingabe an einem Stück,
 *   - früh im Text liegen,
 *   - einen großen Teil des Textes abdecken.
 *
 * In den Stichwörtern zählen nur Wortanfänge. In einer langen Stichwortliste
 * steckt fast jede Buchstabenfolge irgendwo verstreut, und solche Treffer
 * könnte niemand nachvollziehen.
 */

import { shellNav, type ShellApp, type ShellArea } from '@/lib/learning-shell';

/** Ein zusammenhängender Trefferbereich, für die Hervorhebung. */
export interface MatchRange {
  start: number;
  /** Ausschließlich, wie bei `slice`. */
  end: number;
}

export interface FuzzyMatch {
  /** Höher ist besser. Ohne Treffer wird `null` geliefert, nicht 0. */
  score: number;
  ranges: MatchRange[];
  /** Steht die Eingabe an einem Stück im Text oder nur verstreut? */
  whole: boolean;
}

/**
 * Vereinheitlicht Text für den Vergleich: Kleinschreibung, diakritische
 * Zeichen entfernt, ß als ss.
 *
 * Diese Fassung ist für Vergleiche gedacht, bei denen die Länge keine Rolle
 * spielt. Für die Trefferhervorhebung wird `foldPreservingLength` benutzt.
 */
export function foldForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe');
}

/**
 * Faltet zeichenweise und liefert garantiert genau ein Zeichen je Eingabezeichen.
 *
 * Das ist die Voraussetzung dafür, dass die ermittelten Trefferbereiche ohne
 * Umrechnung auf den Originaltext passen. „ä" wird deshalb zu „a" (nicht „ae")
 * und „ß" zu „s" (nicht „ss"). Für die Suche genügt das, weil die Eingabe
 * genauso behandelt wird: Wer „strasse" tippt, findet „Straße", weil beide
 * Seiten zu „strase" werden.
 */
function foldPreservingLength(value: string): string {
  let result = '';
  // Bewusst über UTF-16-Einheiten und nicht über Codepunkte: Nur so bleibt die
  // Länge auch bei Ersatzzeichenpaaren (etwa Emoji) exakt erhalten.
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === undefined) continue;
    const mapped = SINGLE_CHAR_FOLD[char];
    if (mapped !== undefined) {
      result += mapped;
      continue;
    }
    const lower = char.toLowerCase();
    const stripped = lower.normalize('NFD').replace(/\p{Diacritic}/gu, '');
    // Ein Zeichen kann sich in mehrere zerlegen. Wir nehmen genau das erste,
    // damit jede Position im Original genau einer im Vergleichstext entspricht.
    result += stripped.length > 0 ? (stripped[0] ?? lower) : lower;
  }
  return result;
}

/**
 * Zeichen, die sich nicht durch Zerlegung falten lassen und deshalb einzeln
 * abgebildet werden. Jeder Eintrag ist genau ein Zeichen lang – die
 * Längentreue ist die ganze Geschäftsgrundlage dieser Tabelle.
 */
const SINGLE_CHAR_FOLD: Readonly<Record<string, string>> = {
  ß: 's',
  æ: 'a',
  Æ: 'a',
  œ: 'o',
  Œ: 'o',
  ø: 'o',
  Ø: 'o',
  đ: 'd',
  ł: 'l',
};

const WORD_BOUNDARY = /[\s\-_/.,:()[\]{}«»„"'`]/;

function isWordStart(text: string, index: number): boolean {
  if (index === 0) return true;
  const previous = text[index - 1];
  if (previous === undefined) return true;
  return WORD_BOUNDARY.test(previous);
}

const SCORE_WORD_START = 12;
const SCORE_CONSECUTIVE = 8;
const SCORE_BASE = 1;
/** Zuschlag, wenn die ganze Eingabe an einem Stück im Text steht. */
const SCORE_WHOLE = 10;
/** Abzug je übersprungenem Zeichen, gedeckelt, damit lange Texte nicht chancenlos sind. */
const PENALTY_GAP = 1;
const PENALTY_GAP_MAX = 12;
/** Abzug für Treffer, die erst im zweiten Anlauf ohne Hervorhebung gefunden wurden. */
const PENALTY_LOOSE = 5;

/**
 * Sucht `query` in `text`.
 *
 * Liefert `null`, wenn nicht alle Zeichen der Eingabe in der richtigen
 * Reihenfolge vorkommen. Eine leere Eingabe gilt als Treffer mit Bewertung 0
 * und ohne hervorgehobene Bereiche – so lässt sich dieselbe Funktion für die
 * ungefilterte Anzeige verwenden.
 */
export function fuzzyMatch(text: string, query: string): FuzzyMatch | null {
  const trimmed = query.trim();
  if (trimmed.length === 0) return { score: 0, ranges: [], whole: true };

  const haystack = foldPreservingLength(text);
  const found = findBest(haystack, foldPreservingLength(trimmed));
  if (found !== null) {
    return { score: found.score, ranges: toRanges(found.positions), whole: found.whole };
  }

  // Zweiter Anlauf mit der vollständigen Faltung.
  //
  // Die längentreue Faltung bildet „ß" auf ein einzelnes „s" ab – wer
  // „strasse" tippt, hat aber zwei. Solche Fälle (ß, æ, œ) lassen sich nur
  // erkennen, wenn die Länge verändert werden darf. Dann stimmen die
  // Positionen nicht mehr mit dem Originaltext überein, weshalb hier bewusst
  // keine Trefferbereiche zurückkommen: lieber ohne Hervorhebung gefunden als
  // gar nicht gefunden – und lieber ohne Hervorhebung als mit einer falschen.
  const loose = findBest(foldForSearch(text), foldForSearch(trimmed));
  return loose && { score: loose.score - PENALTY_LOOSE, ranges: [], whole: loose.whole };
}

/**
 * Zuerst die ganze Eingabe an einem Stück, lieber am Wortanfang als mitten im
 * Wort. Erst wenn es die nicht gibt, die verstreuten Zeichen.
 */
function findBest(
  haystack: string,
  phrase: string,
): { positions: number[]; score: number; whole: boolean } | null {
  let whole = haystack.indexOf(phrase);
  for (let at = whole; at !== -1; at = haystack.indexOf(phrase, at + 1)) {
    if (!isWordStart(haystack, at)) continue;
    whole = at;
    break;
  }
  if (whole !== -1) {
    const positions = Array.from(phrase, (_, index) => whole + index);
    const score = scorePositions(haystack, phrase, positions) + SCORE_WHOLE;
    return { positions, score, whole: true };
  }

  const needle = phrase.replace(/\s+/g, '');
  const positions = matchPositions(haystack, needle);
  return (
    positions && { positions, score: scorePositions(haystack, needle, positions), whole: false }
  );
}

/**
 * Sucht die Positionen der Eingabezeichen im Text.
 *
 * Zwei Durchgänge: Der erste findet überhaupt eine gültige Belegung, der
 * zweite schiebt jeden Treffer so weit nach hinten wie möglich. Ohne den
 * zweiten würde „ausf" in „Code ausführen" das „a" aus „Code" markieren.
 */
function matchPositions(haystack: string, needle: string): number[] | null {
  if (needle.length > haystack.length) return null;

  const positions: number[] = [];
  let cursor = 0;

  for (const char of needle) {
    const found = haystack.indexOf(char, cursor);
    if (found === -1) return null;
    positions.push(found);
    cursor = found + 1;
  }

  for (let i = positions.length - 2; i >= 0; i -= 1) {
    const next = positions[i + 1];
    const current = positions[i];
    const char = needle[i];
    if (next === undefined || current === undefined || char === undefined) continue;
    for (let candidate = next - 1; candidate > current; candidate -= 1) {
      if (haystack[candidate] === char) {
        positions[i] = candidate;
        break;
      }
    }
  }

  return positions;
}

function scorePositions(haystack: string, needle: string, positions: readonly number[]): number {
  let score = 0;
  let previous = -2;

  for (const position of positions) {
    score += SCORE_BASE;
    if (isWordStart(haystack, position)) score += SCORE_WORD_START;
    if (position === previous + 1) score += SCORE_CONSECUTIVE;
    else if (previous >= 0) {
      score -= Math.min((position - previous - 1) * PENALTY_GAP, PENALTY_GAP_MAX);
    }
    previous = position;
  }

  // Früher Beginn und hohe Abdeckung sind Qualitätsmerkmale.
  const first = positions[0] ?? 0;
  score += Math.max(0, 10 - first);
  score += Math.round((needle.length / haystack.length) * 10);

  return score;
}

function toRanges(positions: readonly number[]): MatchRange[] {
  const ranges: MatchRange[] = [];
  for (const position of positions) {
    const last = ranges[ranges.length - 1];
    if (last && last.end === position) last.end = position + 1;
    else ranges.push({ start: position, end: position + 1 });
  }
  return ranges;
}

export interface SearchableEntry {
  /** Wird angezeigt und durchsucht. */
  title: string;
  /** Zusätzlicher Suchtext, der nicht hervorgehoben wird (Kategorie, Stichwörter). */
  keywords?: string;
}

export interface RankedResult<T extends SearchableEntry> {
  item: T;
  score: number;
  ranges: MatchRange[];
}

/**
 * Jedes Wort der Eingabe muss ein Wort der Stichwörter beginnen. Liefert die
 * Bewertung oder `null`.
 */
function keywordScore(keywords: string, query: string): number | null {
  const words = foldForSearch(keywords).split(/[^\p{L}\p{N}]+/u);
  const parts = foldForSearch(query).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  if (!parts.every((part) => words.some((word) => word.startsWith(part)))) return null;
  const letters = parts.join('').length;
  return letters * (SCORE_BASE + SCORE_CONSECUTIVE) + SCORE_WORD_START;
}

/** Treffer unter diesem Anteil des besten sind eher Zufall als Absicht. */
const RELEVANCE = 0.4;

/**
 * Bewertet und sortiert eine Liste.
 *
 * Der Titel zählt voll, Stichwörter nur mit halbem Gewicht: Ein Treffer im
 * sichtbaren Namen ist für die suchende Person nachvollziehbarer als einer in
 * unsichtbaren Zusatzangaben.
 *
 * Verstreute Buchstaben helfen bei Abkürzungen und Tippfehlern. Sobald etwas an
 * einem Stück passt, stören sie nur: „list" meint nicht „Pipeline in Stufen".
 */
export function rankEntries<T extends SearchableEntry>(
  entries: readonly T[],
  query: string,
  limit = 12,
): RankedResult<T>[] {
  const clear: RankedResult<T>[] = [];
  const scattered: RankedResult<T>[] = [];

  for (const item of entries) {
    const titleMatch = fuzzyMatch(item.title, query);
    const keywordMatch = item.keywords ? keywordScore(item.keywords, query) : null;
    const viaKeywords = keywordMatch === null ? null : Math.round(keywordMatch / 2);
    if (titleMatch && titleMatch.score >= (viaKeywords ?? -Infinity)) {
      const { score, ranges, whole } = titleMatch;
      (whole ? clear : scattered).push({ item, score, ranges });
    } else if (viaKeywords !== null) {
      clear.push({ item, score: viaKeywords, ranges: [] });
    }
  }

  const results = clear.length > 0 ? clear : scattered;
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Bei Gleichstand entscheidet die kürzere Bezeichnung: Sie ist meist die
    // allgemeinere und damit wahrscheinlicher gemeinte.
    if (a.item.title.length !== b.item.title.length) {
      return a.item.title.length - b.item.title.length;
    }
    return a.item.title.localeCompare(b.item.title, 'de');
  });

  const best = results[0]?.score ?? 0;
  const lowest = Math.min(best, best * RELEVANCE);
  return results.filter((result) => result.score >= lowest).slice(0, limit);
}

/**
 * Zerlegt einen Text anhand der Trefferbereiche in Abschnitte.
 * Die Oberfläche muss dadurch keine Indexrechnung anstellen.
 */
export function splitByRanges(
  text: string,
  ranges: readonly MatchRange[],
): Array<{ text: string; highlighted: boolean }> {
  if (ranges.length === 0) return [{ text, highlighted: false }];

  const parts: Array<{ text: string; highlighted: boolean }> = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      parts.push({ text: text.slice(cursor, range.start), highlighted: false });
    }
    parts.push({ text: text.slice(range.start, range.end), highlighted: true });
    cursor = range.end;
  }

  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), highlighted: false });
  }

  return parts;
}

/** Arten von Einträgen, mit der Überschrift ihrer Gruppe in der Trefferliste. */
export const SEARCH_KINDS = {
  bereich: 'Bereiche',
  lektion: 'Lektionen',
  begriff: 'Begriffe',
  lab: 'Labs',
  projekt: 'Projekte',
  auftrag: 'Aufträge',
  wiederholung: 'Wiederholen',
  aktion: 'Aktionen',
} as const;

export type SearchKind = keyof typeof SEARCH_KINDS;

export interface SearchEntry extends SearchableEntry {
  id: string;
  kind: SearchKind;
  /** Zielseite. Genau eines von `href` und `action` ist gesetzt. */
  href?: string;
  /** Name einer Aktion, die ohne Seitenwechsel ausgeführt wird. */
  action?: string;
  /** Rechts angezeigter Zusatz, etwa der Modulname oder „abgeschlossen". */
  hint?: string;
  /** Zuletzt angefangen: steht ohne Eingabe oben unter „Weiterlernen". */
  resume?: boolean;
}

/** Aktionen, die es in jeder App gibt. Die Schnellsuche führt sie selbst aus. */
export const APPEARANCE_ENTRIES: readonly SearchEntry[] = [
  {
    id: 'aktion-farbschema',
    title: 'Zwischen Hell und Dunkel wechseln',
    keywords: 'farbschema dark light modus nacht',
    kind: 'aktion',
    action: 'farbschema',
  },
  {
    id: 'aktion-bewegung',
    title: 'Bewegung reduzieren',
    keywords: 'animation ruhig barrierefrei übergänge',
    kind: 'aktion',
    action: 'bewegung',
  },
];

/** Die Bereiche der Hauptnavigation als Einträge, mit Stichwörtern der App. */
export function areaEntries(
  app: ShellApp,
  keywords: Partial<Record<ShellArea, string>>,
): SearchEntry[] {
  return shellNav(app).map((area) => ({
    id: `bereich-${area.id}`,
    title: area.label,
    keywords: keywords[area.id],
    kind: 'bereich',
    href: area.href,
  }));
}

export interface SearchSection {
  title: string;
  items: Array<RankedResult<SearchEntry> & { index: number }>;
}

/**
 * Treffer nach Art gruppiert. Die Gruppe mit dem besten Treffer steht oben,
 * damit Enter immer genau das öffnet, was am besten passt. Jeder Eintrag trägt
 * seine laufende Nummer über alle Gruppen hinweg.
 */
export function searchSections(entries: readonly SearchEntry[], query: string): SearchSection[] {
  const sections = new Map<string, RankedResult<SearchEntry>[]>();
  for (const result of rankEntries(entries, query, 14)) {
    const title = SEARCH_KINDS[result.item.kind];
    const section = sections.get(title);
    if (section) section.push(result);
    else sections.set(title, [result]);
  }
  return numbered([...sections].map(([title, items]) => ({ title, items })));
}

/**
 * Ohne Eingabe: Angefangenes, die Bereiche der App und die Aktionen.
 *
 * Bewusst kein Verlauf im Browser. Was angefangen ist, weiß das Konto, und so
 * steht es auf jedem Gerät gleich da.
 */
export function startSections(entries: readonly SearchEntry[]): SearchSection[] {
  const plain = (item: SearchEntry): RankedResult<SearchEntry> => ({ item, score: 0, ranges: [] });
  const only = (kind: SearchKind): SearchEntry[] => entries.filter((entry) => entry.kind === kind);
  return numbered(
    [
      { title: 'Weiterlernen', items: entries.filter((entry) => entry.resume).map(plain) },
      { title: SEARCH_KINDS.bereich, items: only('bereich').map(plain) },
      { title: SEARCH_KINDS.aktion, items: only('aktion').map(plain) },
    ].filter((section) => section.items.length > 0),
  );
}

function numbered(
  sections: ReadonlyArray<{ title: string; items: RankedResult<SearchEntry>[] }>,
): SearchSection[] {
  let index = 0;
  return sections.map(({ title, items }) => ({
    title,
    items: items.map((item) => ({ ...item, index: index++ })),
  }));
}
