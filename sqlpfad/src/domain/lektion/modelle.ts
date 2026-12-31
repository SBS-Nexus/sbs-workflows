/**
 * Rechenteil der kleinen Modelle, die direkt in einer Lektion stehen.
 *
 * Je Modul gibt es genau eines, dort, wo ein Regler mehr erklärt als ein
 * Absatz (docs/LERNERLEBNIS.md, Etappe 5). Ein Modell wird nicht bewertet und
 * nicht gespeichert, und es fragt keinen Server. Damit es trotzdem nichts
 * Falsches behauptet, vergleicht `tests/sql/modelle.integration.test.ts` jede
 * Stellung mit einem echten SQL Server. Nur das Register rechnet vereinfacht
 * und sagt das auch.
 */

/** Welche Lektion welches Modell zeigt. */
export const MODELL_VON_LEKTION = {
  'lektion-null-heisst-nicht-leer': 'drei-antworten',
  'lektion-verarbeitungsreihenfolge': 'reihenfolge',
  'lektion-auch-die-ohne-gegenstueck': 'join',
  'lektion-alles-oder-nichts': 'transaktion',
  'lektion-mit-datum-rechnen': 'kalender',
  'lektion-ergebnisse-kombinieren': 'mengen',
  'lektion-laufende-summen': 'fenster',
  'lektion-indizes': 'register',
} as const;

export type ModellName = (typeof MODELL_VON_LEKTION)[keyof typeof MODELL_VON_LEKTION];

export function modellVonLektion(slug: string): ModellName | null {
  return Object.hasOwn(MODELL_VON_LEKTION, slug)
    ? MODELL_VON_LEKTION[slug as keyof typeof MODELL_VON_LEKTION]
    : null;
}

/** „1 Tag“, „2 Tage“. */
export function anzahl(zahl: number, eins: string, viele: string): string {
  return `${zahl.toLocaleString('de-DE')} ${Math.abs(zahl) === 1 ? eins : viele}`;
}

// ---------------------------------------------------------------------------
// Drei Antworten: wahr, falsch, unbekannt
// ---------------------------------------------------------------------------

export type Antwort = 'wahr' | 'falsch' | 'unbekannt';

export const STADT_BEDINGUNGEN = ["Stadt = 'Mannheim'", 'Stadt = NULL', 'Stadt IS NULL'] as const;
export type StadtBedingung = (typeof STADT_BEDINGUNGEN)[number];

export const STAEDTE: readonly { name: string; stadt: string | null }[] = [
  { name: 'Anna Brandt', stadt: 'Mannheim' },
  { name: 'Mehmet Kaya', stadt: 'Weinheim' },
  { name: 'Elif Yilmaz', stadt: null },
];

export function antwort(bedingung: StadtBedingung, stadt: string | null): Antwort {
  if (bedingung === 'Stadt IS NULL') return stadt === null ? 'wahr' : 'falsch';
  if (bedingung === 'Stadt = NULL' || stadt === null) return 'unbekannt';
  return stadt === 'Mannheim' ? 'wahr' : 'falsch';
}

export function antwortUrteil(bedingung: StadtBedingung): string {
  switch (bedingung) {
    case "Stadt = 'Mannheim'":
      return 'Eine Zeile bleibt. Bei Elif Yilmaz ist die Antwort nicht falsch, sondern unbekannt.';
    case 'Stadt = NULL':
      return 'Keine Zeile bleibt. Ein Vergleich mit einem unbekannten Wert ist nie wahr.';
    case 'Stadt IS NULL':
      return 'Eine Zeile bleibt: Elif Yilmaz. IS NULL fragt, ob ein Wert fehlt, und das ist immer klar.';
  }
}

// ---------------------------------------------------------------------------
// Reihenfolge: Was macht welcher Teil der Abfrage, und wann?
// ---------------------------------------------------------------------------

export const ABFRAGE_SCHRITTE = ['FROM', 'WHERE', 'SELECT', 'ORDER BY'] as const;

/** So wie man sie schreibt. Die Nummer sagt, wann der Teil an der Reihe ist. */
export const ABFRAGE_ZEILEN: readonly { code: string; schritt: number }[] = [
  { code: 'SELECT Name, Stundensatz * 8 AS Tagessatz', schritt: 3 },
  { code: 'FROM Mitarbeitende', schritt: 1 },
  { code: 'WHERE Stundensatz > 65', schritt: 2 },
  { code: 'ORDER BY Tagessatz DESC, Name', schritt: 4 },
];

export const TEAM: readonly { name: string; satz: number }[] = [
  { name: 'Katrin Storz', satz: 68 },
  { name: 'Tobias Renner', satz: 64.5 },
  { name: 'Miriam Hoff', satz: 68 },
  { name: 'Paul Denk', satz: 71 },
];

export interface Zwischenstand {
  spalten: readonly [string, string];
  zeilen: readonly (readonly [string, number])[];
}

export function zwischenstand(schritt: number): Zwischenstand {
  const team = schritt >= 2 ? TEAM.filter((person) => person.satz > 65) : TEAM;
  if (schritt < 3) {
    return { spalten: ['Name', 'Stundensatz'], zeilen: team.map((p) => [p.name, p.satz]) };
  }
  const zeilen = team.map((p): [string, number] => [p.name, p.satz * 8]);
  if (schritt === 4) zeilen.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de'));
  return { spalten: ['Name', 'Tagessatz'], zeilen };
}

export function reihenfolgeUrteil(schritt: number): string {
  switch (schritt) {
    case 1:
      return 'FROM holt die ganze Tabelle, alle vier Zeilen. SELECT war noch nicht an der Reihe.';
    case 2:
      return 'WHERE wirft eine Zeile hinaus. Den Namen Tagessatz gibt es hier noch nicht.';
    case 3:
      return 'SELECT rechnet und vergibt den Namen Tagessatz. Ab jetzt gibt es ihn.';
    default:
      return 'ORDER BY sortiert zuletzt. Deshalb darf hier Tagessatz stehen.';
  }
}

// ---------------------------------------------------------------------------
// JOIN: Wer bleibt, wenn der Partner fehlt?
// ---------------------------------------------------------------------------

export type JoinArt = 'INNER JOIN' | 'LEFT JOIN' | 'LEFT JOIN + IS NULL';

export const JOIN_KUNDEN: readonly { id: number; name: string }[] = [
  { id: 1, name: 'Anna Brandt' },
  { id: 3, name: 'Sofia Adler' },
  { id: 7, name: 'Elif Yilmaz' },
];

export const JOIN_AUFTRAEGE: readonly { id: number; kundeId: number; bezeichnung: string }[] = [
  { id: 1, kundeId: 1, bezeichnung: 'Steckdosen im Wohnzimmer erneuern' },
  { id: 2, kundeId: 1, bezeichnung: 'Tropfenden Wasserhahn abdichten' },
  { id: 4, kundeId: 3, bezeichnung: 'Heizung macht Geräusche' },
];

export interface Verbindung {
  name: string;
  auftrag: string | null;
}

export function verbinde(art: JoinArt): Verbindung[] {
  return JOIN_KUNDEN.flatMap((kunde): Verbindung[] => {
    const partner = JOIN_AUFTRAEGE.filter((auftrag) => auftrag.kundeId === kunde.id);
    if (partner.length === 0) {
      return art === 'INNER JOIN' ? [] : [{ name: kunde.name, auftrag: null }];
    }
    return art === 'LEFT JOIN + IS NULL'
      ? []
      : partner.map((auftrag) => ({ name: kunde.name, auftrag: auftrag.bezeichnung }));
  });
}

export function joinUrteil(art: JoinArt): string {
  switch (art) {
    case 'INNER JOIN':
      return '3 Zeilen. Elif Yilmaz fehlt, denn dazu gibt es keinen Auftrag.';
    case 'LEFT JOIN':
      return '4 Zeilen. Elif Yilmaz bleibt, und wo der Auftrag stünde, steht NULL.';
    case 'LEFT JOIN + IS NULL':
      return '1 Zeile. Übrig bleibt nur, wer noch nie etwas beauftragt hat.';
  }
}

// ---------------------------------------------------------------------------
// Transaktion: Was gilt schon, und was nur für dich?
// ---------------------------------------------------------------------------

export type Anweisung = 'BEGIN' | 'UPDATE' | 'COMMIT' | 'ROLLBACK';

export interface Transaktion {
  /** Zuteilung von Auftrag 5, wie sie fest in der Datenbank steht. */
  gespeichert: string;
  /** Zuteilung, wie du sie gerade siehst. */
  eigene: string;
  offen: boolean;
  meldung: string;
}

export const ZUTEILUNG_VORHER = 'Paul Denk';
export const ZUTEILUNG_NACHHER = 'Tobias Renner';

export const TRANSAKTION_START: Transaktion = {
  gespeichert: ZUTEILUNG_VORHER,
  eigene: ZUTEILUNG_VORHER,
  offen: false,
  meldung: 'Noch nichts geschehen. Fang mit BEGIN an, oder probier UPDATE ohne Klammer.',
};

export function fuehreAus(stand: Transaktion, anweisung: Anweisung): Transaktion {
  const geaendert = stand.eigene !== stand.gespeichert;
  switch (anweisung) {
    case 'BEGIN':
      return stand.offen
        ? {
            ...stand,
            meldung: 'Die Klammer ist schon offen. Schließ sie mit COMMIT oder ROLLBACK.',
          }
        : {
            ...stand,
            offen: true,
            meldung: 'Die Klammer ist offen. Ab jetzt gilt alles oder nichts.',
          };
    case 'UPDATE':
      return stand.offen
        ? {
            ...stand,
            eigene: ZUTEILUNG_NACHHER,
            meldung: 'Nur du siehst die Änderung. Wer die Zeile auch braucht, muss oft warten.',
          }
        : {
            ...stand,
            eigene: ZUTEILUNG_NACHHER,
            gespeichert: ZUTEILUNG_NACHHER,
            meldung: 'Ohne BEGIN gilt die Änderung sofort. Ein ROLLBACK holt sie nicht zurück.',
          };
    case 'COMMIT':
      if (!stand.offen) {
        return {
          ...stand,
          meldung: 'Fehler 3902: Es gibt keine offene Transaktion zum Abschließen.',
        };
      }
      return {
        ...stand,
        gespeichert: stand.eigene,
        offen: false,
        meldung: geaendert
          ? 'Abgeschlossen. Jetzt gilt die Änderung für alle.'
          : 'Abgeschlossen. Geändert war nichts, also bleibt alles, wie es war.',
      };
    case 'ROLLBACK':
      if (!stand.offen) {
        return {
          ...stand,
          meldung: 'Fehler 3903: Es gibt keine offene Transaktion zum Zurücknehmen.',
        };
      }
      return {
        ...stand,
        eigene: stand.gespeichert,
        offen: false,
        meldung: geaendert
          ? 'Zurückgenommen. Es ist, als wäre nichts geschehen.'
          : 'Zurückgenommen. Geändert war nichts, also bleibt alles, wie es war.',
      };
  }
}

// ---------------------------------------------------------------------------
// Kalender: DATEDIFF zählt Grenzen
// ---------------------------------------------------------------------------

/** Der 25. Dezember 2025 und die 14 Tage danach. */
export const KALENDERTAGE: readonly string[] = Array.from({ length: 15 }, (_, i) =>
  new Date(Date.UTC(2025, 11, 25 + i)).toISOString().slice(0, 10),
);

export interface Datumsabstand {
  tage: number;
  monate: number;
  jahre: number;
}

export function datumsabstand(anfang: string, ende: string): Datumsabstand {
  const teile = (datum: string): [number, number, number] => {
    const [jahr, monat, tag] = datum.split('-').map(Number);
    return [jahr!, monat!, tag!];
  };
  const [j1, m1, t1] = teile(anfang);
  const [j2, m2, t2] = teile(ende);
  return {
    tage: Math.round((Date.UTC(j2, m2 - 1, t2) - Date.UTC(j1, m1 - 1, t1)) / 86_400_000),
    monate: (j2 - j1) * 12 + (m2 - m1),
    jahre: j2 - j1,
  };
}

export function datumUrteil(anfang: string, ende: string): string {
  const { tage, jahre } = datumsabstand(anfang, ende);
  const inTagen = anzahl(tage, 'Tag', 'Tage').replace('-', '−');
  if (tage === 0) return 'Derselbe Tag, also liegt keine Grenze dazwischen: überall 0.';
  if (tage < 0) return `Das Ende liegt vor dem Anfang, also zählt DATEDIFF rückwärts: ${inTagen}.`;
  if (jahre === 0) return `${inTagen}, aber 0 Monate. Der Monatswechsel liegt nicht dazwischen.`;
  return `${inTagen}, und trotzdem 1 Monat und 1 Jahr. Gezählt wird nur, dass Neujahr dazwischenliegt.`;
}

// ---------------------------------------------------------------------------
// Mengen: Zwei Ergebnisse, vier Arten, sie zu verbinden
// ---------------------------------------------------------------------------

export const MENGEN_OPERATIONEN = ['UNION', 'UNION ALL', 'EXCEPT', 'INTERSECT'] as const;
export type MengenOperation = (typeof MENGEN_OPERATIONEN)[number];

/** Positionen von Auftrag 1. Das Kleinmaterial steht so oft darin, wie der Regler sagt. */
export function ergebnisA(wieOft: number): string[] {
  return [
    'Arbeitszeit',
    'Steckdose Unterputz',
    ...Array.from({ length: wieOft }, () => 'Kleinmaterial'),
  ];
}

/** Positionen von Auftrag 10. */
export const ERGEBNIS_B: readonly string[] = ['Arbeitszeit', 'Bewegungsmelder', 'Kleinmaterial'];

export function kombiniere(operation: MengenOperation, wieOft: number): string[] {
  const a = ergebnisA(wieOft);
  switch (operation) {
    case 'UNION':
      return [...new Set([...a, ...ERGEBNIS_B])];
    case 'UNION ALL':
      return [...a, ...ERGEBNIS_B];
    case 'EXCEPT':
      return [...new Set(a)].filter((zeile) => !ERGEBNIS_B.includes(zeile));
    case 'INTERSECT':
      return [...new Set(a)].filter((zeile) => ERGEBNIS_B.includes(zeile));
  }
}

export function mengenUrteil(operation: MengenOperation, wieOft: number): string {
  const zeilen = anzahl(kombiniere(operation, wieOft).length, 'Zeile', 'Zeilen');
  switch (operation) {
    case 'UNION':
      return `${zeilen}. Jede Bezeichnung kommt genau einmal vor, egal wie oft sie in A steht.`;
    case 'UNION ALL':
      return `${zeilen}. Nichts wird verglichen und nichts entfernt, A und B stehen einfach untereinander.`;
    case 'EXCEPT':
      return `${zeilen}. Es bleibt, was in A steht und in B fehlt.`;
    case 'INTERSECT':
      return `${zeilen}. Es bleibt, was in beiden steht, und zwar nur einmal.`;
  }
}

// ---------------------------------------------------------------------------
// Fenster: Welche Zeilen sieht die Summe?
// ---------------------------------------------------------------------------

export const BETRAEGE: readonly number[] = [200, 50, 100, 50, 100];
export type Fensterart = 'OVER (ORDER BY PositionId)' | 'OVER ()';

/** So viele Zeilen von oben sieht die Summe in Zeile `nummer`. */
export function fensterGroesse(art: Fensterart, nummer: number): number {
  return art === 'OVER ()' ? BETRAEGE.length : nummer;
}

export function fensterSumme(art: Fensterart, nummer: number): number {
  return BETRAEGE.slice(0, fensterGroesse(art, nummer)).reduce(
    (summe, betrag) => summe + betrag,
    0,
  );
}

export function fensterUrteil(art: Fensterart, nummer: number): string {
  const summe = fensterSumme(art, nummer);
  if (art === 'OVER ()') {
    const betrag = BETRAEGE[nummer - 1]!;
    return `Zeile ${nummer} sieht alle fünf Zeilen, Summe ${summe}. Ihr Anteil ist ${betrag} von ${summe}, also ${(100 * betrag) / summe} Prozent.`;
  }
  if (nummer === 1) return `Zeile 1 sieht nur sich selbst: ${summe}.`;
  return `Zeile ${nummer} sieht sich und alles darüber: ${BETRAEGE.slice(0, nummer).join(' + ')} = ${summe}.`;
}

// ---------------------------------------------------------------------------
// Register: Was kostet Suchen, was kostet Schreiben?
// ---------------------------------------------------------------------------

export interface Suchaufwand {
  zeilen: number;
  /** Stellen, die eine Suche ansieht. */
  lesen: number;
  /** Stellen, an die ein INSERT schreibt: die Tabelle und jeder Index. */
  schreiben: number;
}

/** Der Regler geht in Zehnerschritten: 1 heißt 10 Zeilen, 7 heißt 10 Millionen. */
export function suchaufwand(stellen: number, indizes: number): Suchaufwand {
  const zeilen = 10 ** stellen;
  return {
    zeilen,
    lesen: indizes === 0 ? zeilen : Math.floor(Math.log2(zeilen)) + 1,
    schreiben: 1 + indizes,
  };
}

export function registerUrteil(stellen: number, indizes: number): string {
  const { zeilen, lesen, schreiben } = suchaufwand(stellen, indizes);
  if (indizes === 0) {
    return zeilen <= 100
      ? `Ein Scan sieht alle ${zeilen} Zeilen an. Bei so wenigen merkt das niemand.`
      : `Ein Scan sieht alle ${zeilen.toLocaleString('de-DE')} Zeilen an, auch wenn nur eine passt.`;
  }
  if (indizes === 1) {
    return `Der Index auf der gesuchten Spalte führt in etwa ${lesen} Schritten ans Ziel. Jedes INSERT schreibt dafür an 2 Stellen.`;
  }
  return `Die Suche braucht weiter etwa ${lesen} Schritte, der Rest hilft ihr nicht. Aber jedes INSERT schreibt an ${schreiben} Stellen.`;
}
