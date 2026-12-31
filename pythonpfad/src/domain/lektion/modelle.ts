/**
 * Rechenteil der kleinen Modelle, die direkt in einer Lektion stehen.
 *
 * Je Modul gibt es genau eines, dort, wo ein Regler mehr erklärt als ein
 * Absatz (docs/LERNERLEBNIS.md, Etappe 5). Ein Modell wird nicht bewertet und
 * nicht gespeichert. Was hier herauskommt, muss Python genauso ausgeben:
 * `scripts/modell-proben.ts` stellt jeden Regler einmal auf jeden Wert, und
 * die CI rechnet das in echtem Python nach.
 */

/** Welche Lektion welches Modell zeigt. */
export const MODELL_VON_LEKTION = {
  'eingabe-verarbeitung-ausgabe': 'fehlersuche',
  'zahlen-und-rechnen': 'tische',
  'mehrere-faelle-mit-elif': 'treppe',
  'while-schleife': 'drehtuer',
  'index-und-ausschnitt': 'schliessfaecher',
  mengen: 'gaesteliste',
  'parameter-und-rueckgabe': 'automat',
  'ausnahmen-abfangen': 'netz',
} as const;

export type ModellName = (typeof MODELL_VON_LEKTION)[keyof typeof MODELL_VON_LEKTION];

export function modellVonLektion(slug: string): ModellName | null {
  return Object.hasOwn(MODELL_VON_LEKTION, slug)
    ? MODELL_VON_LEKTION[slug as keyof typeof MODELL_VON_LEKTION]
    : null;
}

/** „1 Platz“, „2 Plätze“. */
function anzahl(zahl: number, eins: string, viele: string): string {
  return `${zahl} ${zahl === 1 ? eins : viele}`;
}

/** So schreibt Python eine Kommazahl: immer mit Punkt und mindestens einer Stelle. */
export function alsFloat(zahl: number): string {
  return Number.isInteger(zahl) ? `${zahl}.0` : String(zahl);
}

/** So schreibt Python eine Liste von Texten. */
export function alsListe(texte: readonly string[]): string {
  return `[${texte.map((text) => `'${text}'`).join(', ')}]`;
}

// ---------------------------------------------------------------------------
// Eingabe, Verarbeitung, Ausgabe: In welchem Teil steckt der Fehler?
// ---------------------------------------------------------------------------

export type Fehlerort = 'keiner' | 'eingabe' | 'verarbeitung' | 'ausgabe';

export interface Rechnung {
  /** Die drei Zeilen des Programms. */
  zeilen: readonly [string, string, string];
  ausgabe: number;
  richtig: number;
}

export const STUNDENLOHN = 20;

/** Lohn für eine Schicht. Ein Fehler steckt höchstens in einem der drei Teile. */
export function rechnung(stunden: number, fehler: Fehlerort): Rechnung {
  const eingabe = fehler === 'eingabe' ? stunden * 10 : stunden;
  const lohn = fehler === 'verarbeitung' ? eingabe + STUNDENLOHN : eingabe * STUNDENLOHN;
  return {
    zeilen: [
      `stunden = ${eingabe}`,
      `lohn = stunden ${fehler === 'verarbeitung' ? '+' : '*'} ${STUNDENLOHN}`,
      `print(${fehler === 'ausgabe' ? 'stunden' : 'lohn'})`,
    ],
    ausgabe: fehler === 'ausgabe' ? eingabe : lohn,
    richtig: stunden * STUNDENLOHN,
  };
}

export function rechnungUrteil(stunden: number, fehler: Fehlerort): string {
  const { ausgabe, richtig } = rechnung(stunden, fehler);
  switch (fehler) {
    case 'keiner':
      return `Ausgabe ${ausgabe}. Du änderst nur die Eingabe, die beiden Zeilen darunter bleiben gleich.`;
    case 'eingabe':
      return `Ausgabe ${ausgabe} statt ${richtig}. Gerechnet wird richtig, aber mit ${stunden * 10} Stunden.`;
    case 'verarbeitung':
      return `Ausgabe ${ausgabe} statt ${richtig}. Die Eingabe stimmt, gerechnet wird mit Plus statt Mal.`;
    case 'ausgabe':
      return `Ausgabe ${ausgabe} statt ${richtig}. Der Lohn ist richtig berechnet, gezeigt werden die Stunden.`;
  }
}

// ---------------------------------------------------------------------------
// Tische: Was passt ganz hinein, und was bleibt übrig?
// ---------------------------------------------------------------------------

export interface Tischplan {
  /** Ergebnis von `//`. */
  volle: number;
  /** Ergebnis von `%`. */
  rest: number;
}

export function tischplan(personen: number, plaetze: number): Tischplan {
  return { volle: Math.floor(personen / plaetze), rest: personen % plaetze };
}

export function tischUrteil(personen: number, plaetze: number): string {
  const { volle, rest } = tischplan(personen, plaetze);
  if (volle === 0) {
    return `Kein Tisch wird voll, deshalb ist // hier 0. Alle ${personen} bleiben im Rest.`;
  }
  const tische = anzahl(volle, 'voller Tisch', 'volle Tische');
  if (rest === 0) return `${tische}, niemand bleibt übrig. Geht es auf, ist % genau 0.`;
  return `${tische}, ${anzahl(rest, 'Person bleibt', 'Personen bleiben')} für den nächsten Tisch.`;
}

// ---------------------------------------------------------------------------
// Treppe: Welche Stufe fängt den Wert ab?
// ---------------------------------------------------------------------------

export interface Stufe {
  grenze: number;
  name: string;
}

export type Reihenfolge = 'eng' | 'weit';

export const STUFEN: Record<Reihenfolge, readonly [Stufe, Stufe]> = {
  eng: [
    { grenze: 1000, name: 'Grundtarif' },
    { grenze: 3000, name: 'Mitteltarif' },
  ],
  weit: [
    { grenze: 3000, name: 'Mitteltarif' },
    { grenze: 1000, name: 'Grundtarif' },
  ],
};

export const SONST = 'Hochtarif';

/** Nummer des Zweigs, der läuft: 0, 1 oder 2 für `else`. */
export function treppenZweig(verbrauch: number, reihenfolge: Reihenfolge): 0 | 1 | 2 {
  const [erste, zweite] = STUFEN[reihenfolge];
  if (verbrauch <= erste.grenze) return 0;
  return verbrauch <= zweite.grenze ? 1 : 2;
}

export function tarif(verbrauch: number, reihenfolge: Reihenfolge): string {
  const zweig = treppenZweig(verbrauch, reihenfolge);
  return zweig === 2 ? SONST : STUFEN[reihenfolge][zweig].name;
}

export function treppenUrteil(verbrauch: number, reihenfolge: Reihenfolge): string {
  const name = tarif(verbrauch, reihenfolge);
  const richtig = tarif(verbrauch, 'eng');
  if (name !== richtig) {
    return `Es wird ${name}, richtig wäre ${richtig}. Die weite Grenze steht oben und fängt alles ab.`;
  }
  if (reihenfolge === 'weit') {
    return `${name} stimmt hier. Zieh den Verbrauch unter 1000, dann zeigt sich der Fehler.`;
  }
  if (treppenZweig(verbrauch, reihenfolge) === 2) {
    return `Keine Bedingung trifft zu, also gilt else: ${name}.`;
  }
  return `${name}. Alles unter der Zeile, die zutrifft, schaut Python nicht mehr an.`;
}

// ---------------------------------------------------------------------------
// Drehtür: Wie oft geht es hindurch?
// ---------------------------------------------------------------------------

export const PREIS = 30;
/** So viele Werte zeigt das Modell höchstens, wenn die Schleife nie endet. */
export const DREHTUER_GRENZE = 6;

export interface Drehtuer {
  /** Guthaben bei jeder Prüfung, die letzte beendet die Schleife. */
  werte: readonly number[];
  endlos: boolean;
}

export function drehtuer(guthaben: number, abzug: number): Drehtuer {
  if (abzug === 0 && guthaben >= PREIS) {
    return { werte: Array.from({ length: DREHTUER_GRENZE }, () => guthaben), endlos: true };
  }
  const werte = [guthaben];
  let stand = guthaben;
  while (stand >= PREIS) {
    stand -= abzug;
    werte.push(stand);
  }
  return { werte, endlos: false };
}

export function drehtuerUrteil(guthaben: number, abzug: number): string {
  const { werte, endlos } = drehtuer(guthaben, abzug);
  if (endlos) {
    return `Endlos: Das Guthaben bleibt bei ${guthaben}, also ist die Bedingung immer wahr.`;
  }
  const letzter = werte.at(-1)!;
  if (werte.length === 1) {
    return `Kein Durchlauf. Schon die erste Prüfung sagt Nein, denn ${letzter} ist kleiner als ${PREIS}.`;
  }
  return `${anzahl(werte.length - 1, 'Durchlauf', 'Durchläufe')}. Bei ${letzter} sagt die Prüfung Nein, und es geht dahinter weiter.`;
}

// ---------------------------------------------------------------------------
// Schließfächer: Welche Fächer gehören zum Ausschnitt?
// ---------------------------------------------------------------------------

export const UMSAETZE: readonly { tag: string; betrag: number }[] = [
  { tag: 'Mo', betrag: 320 },
  { tag: 'Di', betrag: 410 },
  { tag: 'Mi', betrag: 380 },
  { tag: 'Do', betrag: 295 },
  { tag: 'Fr', betrag: 450 },
  { tag: 'Sa', betrag: 610 },
  { tag: 'So', betrag: 0 },
];

/** Nummern der Fächer in `umsaetze[start:stopp]`. */
export function ausschnitt(start: number, stopp: number): number[] {
  return UMSAETZE.map((_, i) => i).slice(start, stopp);
}

export function ausschnittUrteil(start: number, stopp: number): string {
  const faecher = ausschnitt(start, stopp);
  if (faecher.length === 0) {
    return start === stopp
      ? 'Eine leere Liste: Der Ausschnitt hört auf, bevor er anfängt.'
      : 'Eine leere Liste: Das Ende liegt vor dem Anfang. Einen Fehler gibt es dafür nicht.';
  }
  const menge =
    stopp - start === faecher.length
      ? `${stopp} − ${start} = ${anzahl(faecher.length, 'Fach', 'Fächer')}`
      : anzahl(faecher.length, 'Fach', 'Fächer');
  return stopp < UMSAETZE.length
    ? `${menge}. Fach ${stopp} gehört nicht mehr dazu.`
    : `${menge}. Der Ausschnitt reicht bis zum letzten Fach.`;
}

// ---------------------------------------------------------------------------
// Gästelisten: Wer steht wo?
// ---------------------------------------------------------------------------

export const GAESTE = ['Ada', 'Ben', 'Cem', 'Dana'] as const;
export type Gast = (typeof GAESTE)[number];
export type Verknuepfung = '|' | '&' | '-';

export interface Gaestelisten {
  montag: readonly Gast[];
  dienstag: readonly Gast[];
}

export const GAESTE_START: Gaestelisten = {
  montag: ['Ada', 'Ben', 'Cem'],
  dienstag: ['Ben', 'Dana'],
};

/** Trägt einen Gast ein oder aus, immer in der Reihenfolge von `GAESTE`. */
export function gastUmtragen(
  listen: Gaestelisten,
  tag: keyof Gaestelisten,
  gast: Gast,
): Gaestelisten {
  const drauf = listen[tag].includes(gast);
  return {
    ...listen,
    [tag]: GAESTE.filter((g) => (g === gast ? !drauf : listen[tag].includes(g))),
  };
}

export function verknuepfe(listen: Gaestelisten, zeichen: Verknuepfung): Gast[] {
  return GAESTE.filter((gast) => {
    const mo = listen.montag.includes(gast);
    const di = listen.dienstag.includes(gast);
    if (zeichen === '|') return mo || di;
    return zeichen === '&' ? mo && di : mo && !di;
  });
}

const VERKNUEPFUNG_IN_WORTEN: Record<Verknuepfung, string> = {
  '|': 'auf mindestens einer Liste',
  '&': 'auf beiden Listen',
  '-': 'am Montag, aber nicht am Dienstag',
};

export function gaesteUrteil(listen: Gaestelisten, zeichen: Verknuepfung): string {
  const wer = verknuepfe(listen, zeichen);
  if (wer.length === 0) return `Niemand steht ${VERKNUEPFUNG_IN_WORTEN[zeichen]}.`;
  const namen = wer.length === 1 ? wer[0]! : `${wer.slice(0, -1).join(', ')} und ${wer.at(-1)!}`;
  const doppelt =
    zeichen === '|' && listen.montag.some((gast) => listen.dienstag.includes(gast))
      ? ' Wer auf beiden steht, zählt trotzdem nur einmal.'
      : '';
  return `${namen} ${wer.length === 1 ? 'steht' : 'stehen'} ${VERKNUEPFUNG_IN_WORTEN[zeichen]}.${doppelt}`;
}

// ---------------------------------------------------------------------------
// Automat: Display oder Ausgabefach?
// ---------------------------------------------------------------------------

export type Ende = 'return' | 'print';

/** `round(netto * 1.19, 2)`, gerechnet in ganzen Cent. */
export function bruttoText(netto: number): string {
  return alsFloat(Math.round(netto * 119) / 100);
}

export function automatUrteil(netto: number, ende: Ende): string {
  const wert = bruttoText(netto);
  return ende === 'return'
    ? `${wert} liegt im Ausgabefach. preis bekommt den Wert, und du kannst damit weiterrechnen.`
    : `${wert} steht nur auf dem Display. Das Ausgabefach ist leer, deshalb ist preis None.`;
}

// ---------------------------------------------------------------------------
// Netz: Welchen Weg nimmt das Programm?
// ---------------------------------------------------------------------------

export const EINGABEN = ['12', 'sieben', '3,5', ''] as const;
export type Eingabe = (typeof EINGABEN)[number];

/** Gelingt `int(text)`? Unter den vier Eingaben nur bei der ganzen Zahl. */
export function istGanzeZahl(text: string): boolean {
  return /^\s*[+-]?\d+\s*$/.test(text);
}

export interface Weg {
  /** Was im `except`-Zweig, im `else`-Zweig und hinter dem Block geschieht. */
  abgestuerzt: boolean;
  aufgefangen: boolean;
  dahinter: boolean;
}

export function weg(text: string, netz: boolean): Weg {
  const abgestuerzt = !istGanzeZahl(text);
  return { abgestuerzt, aufgefangen: abgestuerzt && netz, dahinter: !abgestuerzt || netz };
}

export function netzUrteil(text: string, netz: boolean): string {
  const { abgestuerzt, aufgefangen } = weg(text, netz);
  if (!abgestuerzt) {
    return netz
      ? `Aus dem Text wird die Zahl ${Number(text)}. Das Netz hängt da, wird aber nicht gebraucht.`
      : `Aus dem Text wird die Zahl ${Number(text)}. Diesmal ging es auch ohne Netz gut.`;
  }
  const was = text === '' ? 'Ein leerer Text' : `„${text}“`;
  return aufgefangen
    ? `${was} ist keine ganze Zahl. Das Netz fängt den ValueError, und das Programm läuft weiter.`
    : `${was} ist keine ganze Zahl. Ohne Netz bricht das ganze Programm mit einem ValueError ab.`;
}
