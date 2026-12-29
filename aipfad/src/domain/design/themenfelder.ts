/**
 * Themenfelder: wo im Kurs jemand gerade ist.
 *
 * 23 Module in einer Reihe sind ein Inhaltsverzeichnis, keine Landschaft.
 * Jedes Modul gehört deshalb zu genau einem Themenfeld, und jedes Themenfeld
 * hat genau eine Farbe. Sie kehrt überall wieder: im Lernpfad, im Kopf der
 * Lektion, in der Bibliothek, bei den Labs und im Fortschritt. Farbe bedeutet
 * hier immer Ort und nie Zustand; Handlungen bleiben Bernstein.
 *
 * Die Farbwerte sind die Modulfarben des gemeinsamen Vertrags
 * (`src/styles/learning-tokens.css`), hell und dunkel aufgelöst in
 * `globals.css`. Der Vertrag kennt acht Töne; sieben davon reichen, weil nicht
 * das einzelne Modul, sondern das Themenfeld die Farbe trägt. Den achten haben
 * die Aufträge aus dem Betrieb: Sie gehören zu keinem Themenfeld, sondern
 * brauchen mehrere zugleich. Unterscheidbar
 * wird das Modul durch sein Zeichen (`components/ui/modul-zeichen.tsx`).
 *
 * Neue Module: hier einem Themenfeld zuordnen und ein Zeichen ergänzen.
 * `tests/unit/themenfelder.test.ts` meldet beides, wenn es fehlt.
 */

export type ThemenfeldId =
  'start' | 'modelle' | 'verantwortung' | 'code' | 'wissen' | 'systeme' | 'betrieb';

export interface Themenfeld {
  id: ThemenfeldId;
  titel: string;
  /** Ein Satz, worum es in diesem Teil des Kurses geht. */
  text: string;
  /** Nummer der Modulfarbe im gemeinsamen Vertrag (0 bis 7). */
  farbe: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** Kennungen der Module, in Kursreihenfolge. */
  module: readonly string[];
}

export const THEMENFELDER: readonly Themenfeld[] = [
  {
    id: 'start',
    titel: 'Ankommen',
    text: 'Was KI kann, was nicht, und die ersten Werkzeuge.',
    farbe: 7,
    module: ['orientierung', 'technischer-arbeitsplatz'],
  },
  {
    id: 'modelle',
    titel: 'Modelle verstehen',
    text: 'Wie Modelle Text verarbeiten, aus Daten lernen und auf Anweisungen reagieren.',
    farbe: 0,
    module: [
      'llm-grundlagen',
      'prompting-grundlagen',
      'ml-grundlagen',
      'fortgeschrittene-techniken',
    ],
  },
  {
    id: 'verantwortung',
    titel: 'Sicher und verantwortlich',
    text: 'Regeln, Risiken und Schutz, bevor etwas schiefgeht.',
    farbe: 4,
    module: ['ki-verantwortung', 'ki-sicherheit', 'ki-governance'],
  },
  {
    id: 'wissen',
    titel: 'Wissen finden',
    text: 'Wie ein Assistent die richtige Stelle findet und belegt.',
    farbe: 1,
    module: ['embeddings-semantische-suche', 'rag-wissen-mit-quellen'],
  },
  {
    id: 'systeme',
    titel: 'Systeme verbinden',
    text: 'Von der ersten Anfrage bis zum Agenten mit eigenen Werkzeugen.',
    farbe: 3,
    module: [
      'http-und-apis',
      'ki-apis-und-sdks',
      'structured-outputs-tool-calling',
      'tool-calling-praxis',
      'ki-agenten',
      'mcp',
    ],
  },
  {
    id: 'code',
    titel: 'Code und Team',
    text: 'Änderungen festhalten, zusammenführen und sicher ausliefern.',
    farbe: 5,
    module: ['git-grundlagen', 'git-zusammenarbeit', 'ai-coding', 'ci-cd'],
  },
  {
    id: 'betrieb',
    titel: 'Messen und einführen',
    text: 'Zeigen, dass es funktioniert, und es in der Firma tragen.',
    farbe: 2,
    module: ['evaluationen', 'enterprise-ai'],
  },
];

/**
 * Kurzer Name eines Moduls für enge Stellen wie die Zeichensammlung.
 *
 * Die langen Titel haben fast alle dieselbe Form: Name, Trennzeichen,
 * Erläuterung. Der Name allein reicht dort, wo das Zeichen danebensteht.
 */
export function kurzTitel(titel: string): string {
  return titel.split(/: | – | — | in Deutschland/)[0]!;
}

/** Auffangfeld für ein Modul, das noch niemand eingeordnet hat. */
const OHNE_ZUORDNUNG = THEMENFELDER[0]!;

const FELD_VON_MODUL = new Map<string, Themenfeld>(
  THEMENFELDER.flatMap((feld) => feld.module.map((slug) => [slug, feld] as const)),
);

export function themenfeldVon(modulSlug: string): Themenfeld {
  return FELD_VON_MODUL.get(modulSlug) ?? OHNE_ZUORDNUNG;
}

/**
 * Stilobjekt mit den beiden Farben des Themenfelds als eigene Eigenschaften.
 *
 * Tailwind kann Klassen, die erst zur Laufzeit entstehen, nicht erzeugen.
 * Deshalb setzt ein Element `--akzent` und `--akzent-weich`, und die Klassen
 * darunter greifen darauf zu. `--lp-ui-area` bleibt bewusst ungesetzt: Knöpfe,
 * Karten und Balken des Komponentenvertrags behalten Bernstein, weil Farbe
 * hier den Ort zeigt und nicht die Handlung.
 */
export function feldStil(feld: Themenfeld): Record<string, string> {
  return {
    '--akzent': `var(--modul-${feld.farbe})`,
    '--akzent-weich': `var(--modul-${feld.farbe}-weich)`,
  };
}

/** Farbe der Aufträge aus dem Betrieb. */
export const AUFTRAGS_STIL: Record<string, string> = {
  '--akzent': 'var(--modul-6)',
  '--akzent-weich': 'var(--modul-6-weich)',
};

export function modulStil(modulSlug: string): Record<string, string> {
  return feldStil(themenfeldVon(modulSlug));
}

/**
 * Welches Lab zu welchem Modul gehört.
 *
 * Aus den Konzepten allein lässt sich das nicht ableiten: Das Kontextfenster
 * kommt in sechs Modulen vor, sein Lab gehört aber zu den LLM-Grundlagen. Hier
 * steht deshalb das Modul, in dem man das Lab zum ersten Mal wirklich braucht.
 */
export const MODUL_VON_LAB: Readonly<Record<string, string>> = {
  'terminal-lab': 'technischer-arbeitsplatz',
  'tokenizer-lab': 'llm-grundlagen',
  'context-window-lab': 'llm-grundlagen',
  'prompt-repair-lab': 'prompting-grundlagen',
  'modell-labor': 'ml-grundlagen',
  'modell-werkstatt': 'fortgeschrittene-techniken',
  'sicherheits-labor': 'ki-sicherheit',
  'governance-labor': 'ki-governance',
  'semantische-suche-lab': 'embeddings-semantische-suche',
  'rag-pipeline-lab': 'rag-wissen-mit-quellen',
  'http-api-lab': 'http-und-apis',
  'ki-api-lab': 'ki-apis-und-sdks',
  'tool-calling-offline-lab': 'structured-outputs-tool-calling',
  'werkzeug-labor': 'tool-calling-praxis',
  'agenten-labor': 'ki-agenten',
  'mcp-labor': 'mcp',
  'git-state-lab': 'git-grundlagen',
  'branch-lab': 'git-zusammenarbeit',
  'merge-conflict-lab': 'git-zusammenarbeit',
  'code-labor': 'ai-coding',
  'pipeline-labor': 'ci-cd',
  'mess-labor': 'evaluationen',
  'enterprise-labor': 'enterprise-ai',
};

/** Kennungen der Labs eines Moduls, in der Reihenfolge der Liste oben. */
export function labsVonModul(modulSlug: string): string[] {
  return Object.entries(MODUL_VON_LAB)
    .filter(([, modul]) => modul === modulSlug)
    .map(([lab]) => lab);
}

/**
 * Ordnet Einträge nach Themenfeld und darin nach der Reihenfolge der Module.
 * Leere Felder fallen weg. Einträge ohne bekanntes Modul landen gesammelt im
 * letzten Feld `null`, damit nichts still verschwindet.
 */
export function nachThemenfeld<T>(
  eintraege: readonly T[],
  modulSlug: (eintrag: T) => string | undefined,
): { feld: Themenfeld | null; eintraege: T[] }[] {
  const gruppen: { feld: Themenfeld | null; eintraege: T[] }[] = THEMENFELDER.map((feld) => ({
    feld,
    eintraege: feld.module.flatMap((slug) => eintraege.filter((e) => modulSlug(e) === slug)),
  }));
  const bekannt = new Set(gruppen.flatMap((gruppe) => gruppe.eintraege));
  gruppen.push({ feld: null, eintraege: eintraege.filter((e) => !bekannt.has(e)) });
  return gruppen.filter((gruppe) => gruppe.eintraege.length > 0);
}
