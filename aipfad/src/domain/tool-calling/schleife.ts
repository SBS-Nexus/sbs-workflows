/**
 * Ablauf der Werkzeugschleife für das Werkzeug-Labor (Stufe 8, Praxisteil), das
 * Agenten-Labor (Stufe 11), das MCP-Labor (Stufe 12), das Mess-Labor (Stufe 15),
 * das Sicherheits-Labor (Stufe 16), das Governance-Labor (Stufe 17), das
 * Enterprise-Labor (Stufe 20), das Code-Labor (Stufe 13) und das Pipeline-Labor
 * (Stufe 14).
 *
 * Reine Auswahl: gleiche Einstellungen, gleicher Verlauf. Es antwortet KEIN
 * Sprachmodell, kein Werkzeug läuft, und nichts verlässt den Browser. Die
 * Verläufe sind redaktionell vorgegeben. Nachgebildet ist, was mehrere Anbieter
 * übereinstimmend dokumentieren: Aufruf mit Kennung, Ergebnis zu jeder Kennung,
 * jede Runde eine eigene Anfrage (docs/QUELLEN.md, Stufe 8, Praxisteil,
 * sowie Stufen 11, 12, 15, 16, 17 und 20).
 */

export interface Werkzeugaufruf {
  /** Kennung, auf die sich das Ergebnis bezieht. */
  id: string;
  werkzeug: string;
  argumente: Readonly<Record<string, string | number>>;
}

export interface Werkzeugergebnis {
  /** Kennung des beantworteten Aufrufs. */
  zu: string;
  text: string;
  fehler?: boolean | undefined;
}

export type Schritt =
  /** Das Modell endet mit tool_use und schlägt Aufrufe vor. */
  | { art: 'aufruf'; aufrufe: readonly Werkzeugaufruf[] }
  /** Das Programm schickt die Ergebnisse mit der nächsten Anfrage zurück. */
  | { art: 'ergebnis'; ergebnisse: readonly Werkzeugergebnis[] }
  /** Das Programm zeigt etwas an und wartet auf die Person. */
  | { art: 'rueckfrage'; text: string; antwort: string }
  /** Die Person schreibt eine weitere Nachricht. */
  | { art: 'person'; text: string }
  /** Das Modell endet mit einem Text für die Person. */
  | { art: 'antwort'; text: string }
  /** Die API lehnt die Anfrage ab. */
  | { art: 'abgelehnt'; text: string }
  /** Das Programm greift ein oder fasst viele gleiche Runden zusammen. */
  | { art: 'programm'; text: string };

export interface Verlauf {
  /** Für welche Einstellungen der Verlauf gilt; fehlende Schalter sind egal. */
  wenn: Readonly<Record<string, readonly string[]>>;
  bestanden: boolean;
  /** Woran es liegt, dass der Testfall besteht oder scheitert. */
  hinweis: string;
  schritte: readonly Schritt[];
  /** Nur angeben, wenn ein Verlauf Runden zusammenfasst. */
  anfragen?: number | undefined;
}

export interface Testfall {
  id: string;
  titel: string;
  /** Nachricht der Person. */
  frage: string;
  /** Was der Testfall verlangt. */
  erwartet: string;
  verlaeufe: readonly Verlauf[];
}

export interface Schalter {
  id: string;
  name: string;
  optionen: readonly { id: string; text: string }[];
}

/** Gewählte Option je Schalter. */
export type Einstellungen = Readonly<Record<string, string>>;

export interface Fallergebnis {
  fall: Testfall;
  verlauf: Verlauf;
  anfragen: number;
}

export interface Lauf {
  ergebnisse: Fallergebnis[];
  geloest: boolean;
}

/**
 * Anfragen an das Modell: Jede Antwort des Modells und jede Ablehnung gehört
 * zu genau einer Anfrage.
 */
export function zaehleAnfragen(verlauf: Verlauf): number {
  return (
    verlauf.anfragen ??
    verlauf.schritte.filter(
      (s) => s.art === 'aufruf' || s.art === 'antwort' || s.art === 'abgelehnt',
    ).length
  );
}

/** Der erste Verlauf, dessen Bedingungen alle zutreffen. */
export function waehleVerlauf(fall: Testfall, einstellungen: Einstellungen): Verlauf | undefined {
  return fall.verlaeufe.find((v) =>
    Object.entries(v.wenn).every(([schalter, optionen]) =>
      optionen.includes(einstellungen[schalter] ?? ''),
    ),
  );
}

/** `null`, wenn es zu einer Einstellung keinen Verlauf gibt. */
export function fuehreAus(faelle: readonly Testfall[], einstellungen: Einstellungen): Lauf | null {
  const ergebnisse: Fallergebnis[] = [];
  for (const fall of faelle) {
    const verlauf = waehleVerlauf(fall, einstellungen);
    if (!verlauf) return null;
    ergebnisse.push({ fall, verlauf, anfragen: zaehleAnfragen(verlauf) });
  }
  return { ergebnisse, geloest: ergebnisse.every((e) => e.verlauf.bestanden) };
}

/** Alle Kombinationen der Schalter. */
export function alleEinstellungen(schalter: readonly Schalter[]): Einstellungen[] {
  return schalter.reduce<Einstellungen[]>(
    (bisher, s) => bisher.flatMap((e) => s.optionen.map((o) => ({ ...e, [s.id]: o.id }))),
    [{}],
  );
}
