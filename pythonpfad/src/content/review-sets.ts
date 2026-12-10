import type { ReviewSetDraft } from '@/domain/content/schema';

/**
 * Kuratierte Wiederholungssets.
 *
 * Neben den automatisch geplanten Einzelwiederholungen gibt es diese festen
 * Sets. Sie mischen bewusst ältere und neuere Konzepte (Interleaving) und
 * werden erst nach einem zeitlichen Abstand angeboten – ein Abruf am selben Tag
 * misst vor allem das Kurzzeitgedächtnis.
 */
export const reviewSets: ReviewSetDraft[] = [
  {
    slug: 'wiederholung-grundlagen',
    title: 'Wiederholung: Grundlagen',
    description:
      'Ausgabe, Variablen, Rechnen, Text und Eingaben in gemischter Reihenfolge. Wenn dir hier etwas nicht mehr präsent ist, ist das normal – genau dafür ist diese Runde da.',
    unlockAfterDays: 1,
    requiredLessonSlugs: [
      'ausgabe-und-kommentare',
      'variablen-und-zuweisung',
      'zahlen-und-rechnen',
      'text-und-f-strings',
      'eingabe-und-typumwandlung',
    ],
    exerciseSlugs: [
      'e1-print-vorhersage',
      'e1-var-vorhersage',
      'e1-zahlen-division',
      'e1-string-typfehler',
      'e1-input-typ',
      'e1-var-namen',
    ],
  },
  {
    slug: 'wiederholung-entscheidungen',
    title: 'Wiederholung: Entscheidungen',
    description:
      'Vergleiche, if, elif und logische Verknüpfungen – gemischt mit einer Aufgabe aus den Grundlagen, damit beides gleichzeitig abrufbar bleibt.',
    unlockAfterDays: 3,
    requiredLessonSlugs: [
      'vergleiche-und-wahrheitswerte',
      'if-und-else',
      'mehrere-faelle-mit-elif',
      'bedingungen-verknuepfen',
    ],
    exerciseSlugs: [
      'e2-vergleich-vorhersage',
      'e2-if-vorhersage',
      'e2-elif-reihenfolge',
      'e2-logik-vorhersage',
      'e2-logik-truthiness',
      'e1-var-vorhersage',
    ],
  },
  {
    slug: 'wiederholung-schleifen-mix',
    title: 'Wiederholung: Schleifen im Mix',
    description:
      'Schleifen zusammen mit Bedingungen und Grundlagen. Diese Mischung ist anspruchsvoller als eine sortierte Wiederholung – und genau deshalb wirksamer.',
    unlockAfterDays: 7,
    requiredLessonSlugs: [
      'for-schleife-ueber-listen',
      'zaehlen-und-summieren',
      'while-schleife',
      'break-und-continue',
    ],
    exerciseSlugs: [
      'e3-for-vorhersage',
      'e3-range-vorhersage',
      'e3-while-vorhersage',
      'e3-break-vorhersage',
      'e3-akkumulator-fehler',
      'e2-elif-reihenfolge',
      'e1-zahlen-division',
    ],
  },
  {
    slug: 'wiederholung-listen-und-tupel',
    title: 'Wiederholung: Listen und Tupel',
    description:
      'Index, Ausschnitt, Verändern, Auswerten und Entpacken in gemischter Reihenfolge – dazu eine Schleife aus Modul 3, weil Listen und Schleifen fast immer gemeinsam auftreten.',
    unlockAfterDays: 3,
    requiredLessonSlugs: [
      'index-und-ausschnitt',
      'listen-veraendern',
      'listen-auswerten',
      'tupel-und-entpacken',
    ],
    exerciseSlugs: [
      'e4-index-vorhersage',
      'e4-sort-sorted',
      'e4-auswerten-vorhersage',
      'e4-tupel-vorhersage',
      'e4-index-fehler',
      'e3-for-vorhersage',
    ],
  },
  {
    slug: 'wiederholung-woerterbuecher-und-mengen',
    title: 'Wiederholung: Wörterbücher und Mengen',
    description:
      'Schlüssel und Werte, Zählen, Datensätze und Mengen gemischt mit Listen aus Modul 4 – damit die Wahl zwischen Liste, Wörterbuch und Menge zur Gewohnheit wird.',
    unlockAfterDays: 3,
    requiredLessonSlugs: [
      'schluessel-und-werte',
      'woerterbuch-durchlaufen',
      'listen-von-datensaetzen',
      'mengen',
    ],
    exerciseSlugs: [
      'e5-dict-vorhersage',
      'e5-items-vorhersage',
      'e5-datensatz-vorhersage',
      'e5-menge-vorhersage',
      'e5-dict-get',
      'e4-auswerten-vorhersage',
    ],
  },
  {
    slug: 'wiederholung-funktionen',
    title: 'Wiederholung: Funktionen',
    description:
      'Aufruf, Rückgabe, Standardwerte und Gültigkeitsbereich gemischt mit einer Zählaufgabe aus Modul 5. Wer hier print() und return sicher trennt, hat den wichtigsten Schritt geschafft.',
    unlockAfterDays: 3,
    requiredLessonSlugs: [
      'funktionen-definieren',
      'parameter-und-rueckgabe',
      'standardwerte',
      'gueltigkeitsbereich',
    ],
    exerciseSlugs: [
      'e6-aufruf-vorhersage',
      'e6-return-vorhersage',
      'e6-standard-vorhersage',
      'e6-lokal-vorhersage',
      'e6-print-statt-return',
      'e5-items-vorhersage',
    ],
  },
  {
    slug: 'wiederholung-fehler',
    title: 'Wiederholung: Fehler finden und behandeln',
    description:
      'Tracebacks lesen, stille Fehler eingrenzen, Ausnahmen abfangen und eigene Prüfungen – gemischt mit einer Aufgabe zu Funktionen. Am Ende dieser Runde steht der Einstieg in Python.',
    unlockAfterDays: 3,
    requiredLessonSlugs: [
      'fehlermeldungen-lesen',
      'systematisch-suchen',
      'ausnahmen-abfangen',
      'eigene-pruefungen',
    ],
    exerciseSlugs: [
      'e7-fehlertypen',
      'e7-kontrollausgabe-vorhersage',
      'e7-try-vorhersage',
      'e7-raise-vorhersage',
      'e7-except-zu-breit',
      'e6-return-vorhersage',
    ],
  },
];
