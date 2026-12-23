/**
 * Lernziel → Zuschnitt des Pfads.
 *
 * Das Ziel aus dem Onboarding bestimmt, WELCHE Module der geführte Pfad
 * enthält. Die Einstufung bestimmt das nie (docs/LERNMODELL.md §4): Sie
 * ändert nur die Begründung. Innerhalb eines Pfads wird keine Lektion
 * übersprungen; jede Lektion findet ihre Voraussetzungen weiter vorn im
 * selben Pfad. `lernzielBefunde()` prüft genau das gegen den echten Inhalt.
 *
 * Module außerhalb des Pfads bleiben offen: Sie stehen auf der Pfadseite
 * unter „Weitere Module“ und in der Bibliothek.
 */

export const LERNZIELE = [
  'GENERAL',
  'DEVELOPER',
  'PRODUCT_ROLE',
  'GOVERNANCE_ROLE',
  'LEADERSHIP',
] as const;

export type Lernziel = (typeof LERNZIELE)[number];

/** Dieselben Bezeichnungen wie im Onboarding. */
export const LERNZIEL_BEZEICHNUNG: Record<Lernziel, string> = {
  GENERAL: 'Allgemeines Verständnis',
  DEVELOPER: 'Als Entwickler:in',
  PRODUCT_ROLE: 'Als Product- oder Business-Rolle',
  GOVERNANCE_ROLE: 'Governance und Compliance',
  LEADERSHIP: 'Als Entscheider:in',
};

/** Ohne Terminal und Git: verstehen, gut anleiten, verantwortungsvoll einsetzen. */
const KERN = ['orientierung', 'llm-grundlagen', 'prompting-grundlagen', 'ki-verantwortung'];
/** Wie Modelle aus Daten lernen und wie man ihre Zahlen liest; ohne Code. */
const LERNEN = ['ml-grundlagen'];
/** Wie KI-Assistenten Wissen finden und mit Quellen belegen. */
const WISSEN = ['embeddings-semantische-suche', 'rag-wissen-mit-quellen'];
/** Wie Programme einander und ein Sprachmodell fragen; ohne Terminal und ohne Code. */
const SCHNITTSTELLEN = ['http-und-apis', 'ki-apis-und-sdks'];
/** Strukturierte Ausgaben und Werkzeugaufrufe, offline und ohne Code. */
const WERKZEUGE = ['structured-outputs-tool-calling'];
/** Die Werkzeugschleife samt Rechten und Bestätigung; setzt `SCHNITTSTELLEN` voraus. */
const WERKZEUGPRAXIS = ['tool-calling-praxis'];
/** Auftrag, Grenzen und Prüfung eigenständiger Abläufe; setzt `WERKZEUGPRAXIS` voraus. */
const AGENTEN = ['ki-agenten'];
/** Fremde Werkzeuge anschließen, prüfen und begrenzen; setzt `AGENTEN` voraus. */
const SERVER = ['mcp'];
/**
 * Untergeschobene Anweisungen, Rechte, Schutz in Schichten und Vorfälle; setzt
 * nur `WISSEN` und `WERKZEUGE` voraus und gehört damit auch zu Governance.
 */
const SICHERHEIT = ['ki-sicherheit'];
/**
 * Testsammlung, Bewertung, Zahlen lesen und Freigabe; setzt nur `WISSEN` und
 * `WERKZEUGE` voraus und gehört damit auch zu Governance.
 */
const EVALUATION = ['evaluationen'];
/**
 * Einstufung, menschliche Aufsicht, Beteiligung und die Regeln der drei Länder;
 * setzt nur `KERN` voraus und gehört damit auch zu denen, die entscheiden.
 */
const GOVERNANCE = ['ki-governance'];
/**
 * Auswahl, Einkauf, Erprobung und Steuerung in einer ganzen Firma; setzt nur
 * `GOVERNANCE` voraus und gehört damit auch zu denen, die entscheiden.
 */
const ENTERPRISE = ['enterprise-ai'];
// `ai-coding` (Stufe 13) und `ci-cd` (Stufe 14) bauen auf Git auf und stehen deshalb nur
// im ganzen Kurs. Dasselbe gilt für `fortgeschrittene-techniken` (Stufe 19): Es ist
// ausdrücklich optional und kein Anfänger-Kern (docs/LEHRPLAN.md).

/** `null` heißt: alle Module des Kurses. */
const PFAD_MODULE: Record<Lernziel, readonly string[] | null> = {
  DEVELOPER: null,
  PRODUCT_ROLE: [
    ...KERN,
    ...LERNEN,
    ...WISSEN,
    ...SCHNITTSTELLEN,
    ...WERKZEUGE,
    ...WERKZEUGPRAXIS,
    ...AGENTEN,
    ...SERVER,
    ...SICHERHEIT,
    ...EVALUATION,
    ...GOVERNANCE,
    ...ENTERPRISE,
  ],
  GOVERNANCE_ROLE: [
    ...KERN,
    ...LERNEN,
    ...WISSEN,
    ...WERKZEUGE,
    ...SICHERHEIT,
    ...EVALUATION,
    ...GOVERNANCE,
    ...ENTERPRISE,
  ],
  GENERAL: [...KERN, ...LERNEN, ...WISSEN],
  LEADERSHIP: [...KERN, ...GOVERNANCE, ...ENTERPRISE],
};

/** Wofür der Zuschnitt steht, in einem Satz für die Pfadseite. */
const ZUSCHNITT: Record<Lernziel, string> = {
  DEVELOPER:
    'Er enthält alle Module, vom Terminal über maschinelles Lernen, Git und RAG bis zu Tool Calling, KI-Agenten, MCP, KI-Sicherheit, Evaluationen, KI-Governance, Enterprise AI, AI-Coding und CI/CD.',
  PRODUCT_ROLE:
    'Er führt ohne Terminal und Git von den Grundlagen über verantwortungsvollen Einsatz, maschinelles Lernen und RAG bis zu APIs, Tool Calling, KI-Agenten, MCP, KI-Sicherheit, Evaluationen, KI-Governance und der Einführung in einer ganzen Firma, also zu dem, was du für KI-Produkte verstehen musst.',
  GOVERNANCE_ROLE:
    'Er führt ohne Terminal und Git von den Grundlagen über die KI-Verordnung, maschinelles Lernen und belegte Antworten bis zu Werkzeugberechtigungen, KI-Sicherheit, Evaluationen, den Regeln in Deutschland, Österreich und der Schweiz und der Prüfung von Anbietern, also zu dem, was du für die Bewertung von KI-Systemen brauchst.',
  GENERAL:
    'Er führt ohne Terminal und Git von den Grundlagen über verantwortungsvollen Einsatz und maschinelles Lernen bis dahin, wie KI-Assistenten Wissen finden und mit Quellen belegen.',
  LEADERSHIP:
    'Er bleibt kompakt: was KI kann und was nicht, wie Sprachmodelle arbeiten, wie man sie gut anleitet und verantwortungsvoll einsetzt, welche Regeln in deiner Firma gelten und wie du KI auswählst, einkaufst und einführst.',
};

export function istLernziel(wert: unknown): wert is Lernziel {
  return typeof wert === 'string' && (LERNZIELE as readonly string[]).includes(wert);
}

/**
 * Die Module des Pfads in Kursreihenfolge. Unbekannte Kennungen in der
 * Zuordnung fallen weg; `lernzielBefunde()` meldet sie.
 */
export function pfadModulSlugs(ziel: Lernziel, kursModulSlugs: readonly string[]): string[] {
  const auswahl = PFAD_MODULE[ziel];
  if (auswahl === null) return [...kursModulSlugs];
  return kursModulSlugs.filter((slug) => auswahl.includes(slug));
}

export function istGanzerKurs(ziel: Lernziel): boolean {
  return PFAD_MODULE[ziel] === null;
}

export function zuschnittText(ziel: Lernziel): string {
  return ZUSCHNITT[ziel];
}

// ---------------------------------------------------------------------------
// Inhaltsprüfung
// ---------------------------------------------------------------------------

export interface LernzielBefund {
  severity: 'error';
  where: string;
  message: string;
}

/** Die Form, die die Prüfung braucht — passt auf den geparsten Kurs. */
export interface KursFuerPfad {
  modules: readonly {
    slug: string;
    prerequisiteModuleSlugs: readonly string[];
    lessons: readonly {
      slug: string;
      primaryConceptSlugs: readonly string[];
      prerequisiteConceptSlugs: readonly string[];
    }[];
  }[];
}

/**
 * Jeder Pfad muss für sich tragen: Vorausgesetzte Module stehen im selben
 * Pfad weiter vorn, und jedes vorausgesetzte Konzept einer Lektion führt
 * eine frühere Lektion desselben Pfads ein. Sonst stünde jemand mit dem Ziel
 * „Entscheider:in“ vor einem Begriff, den nur das ausgelassene Terminal-
 * Modul erklärt.
 */
export function lernzielBefunde(kurs: KursFuerPfad): LernzielBefund[] {
  const befunde: LernzielBefund[] = [];
  const kursSlugs = kurs.modules.map((m) => m.slug);

  for (const ziel of LERNZIELE) {
    const auswahl = PFAD_MODULE[ziel];
    for (const slug of auswahl ?? []) {
      if (!kursSlugs.includes(slug)) {
        befunde.push({
          severity: 'error',
          where: `lernziel:${ziel}`,
          message: `Modul "${slug}" gibt es im Kurs nicht.`,
        });
      }
    }

    const pfad = pfadModulSlugs(ziel, kursSlugs);
    const eingefuehrt = new Set<string>();
    const bisher = new Set<string>();
    for (const slug of pfad) {
      const modul = kurs.modules.find((m) => m.slug === slug);
      if (!modul) continue;
      for (const vorher of modul.prerequisiteModuleSlugs) {
        if (!bisher.has(vorher)) {
          befunde.push({
            severity: 'error',
            where: `lernziel:${ziel}/modul:${slug}`,
            message: `Vorausgesetztes Modul "${vorher}" steht nicht weiter vorn in diesem Pfad.`,
          });
        }
      }
      for (const lektion of modul.lessons) {
        for (const konzept of lektion.prerequisiteConceptSlugs) {
          if (!eingefuehrt.has(konzept)) {
            befunde.push({
              severity: 'error',
              where: `lernziel:${ziel}/lektion:${lektion.slug}`,
              message: `Konzept "${konzept}" wird in diesem Pfad nicht vorher eingeführt.`,
            });
          }
        }
        for (const konzept of lektion.primaryConceptSlugs) eingefuehrt.add(konzept);
      }
      bisher.add(slug);
    }
  }
  return befunde;
}
