/**
 * Jede Stellung jedes kleinen Modells als Programm mit erwarteter Ausgabe.
 *
 * Ein Modell rechnet in TypeScript, erklärt aber Python. Beides darf nie
 * auseinanderlaufen. `dump-code-exercises.ts` gibt diese Proben mit aus, und
 * `verify_solutions.py` führt sie in echtem Python aus.
 */
import {
  DREHTUER_GRENZE,
  EINGABEN,
  GAESTE,
  STUFEN,
  UMSAETZE,
  alsListe,
  ausschnitt,
  bruttoText,
  drehtuer,
  rechnung,
  tarif,
  tischplan,
  verknuepfe,
  weg,
  type ModellName,
} from '../src/domain/lektion/modelle';

export interface Modellprobe {
  modell: ModellName;
  /** Läuft für jede Stellung gleich. */
  programm: string;
  stellungen: { name: string; vorher: string; ausgabe: string }[];
}

const bis = (von: number, ende: number, schritt = 1): number[] =>
  Array.from({ length: Math.floor((ende - von) / schritt) + 1 }, (_, i) => von + i * schritt);

const teilmengen = GAESTE.reduce<(typeof GAESTE)[number][][]>(
  (mengen, gast) => [...mengen, ...mengen.map((menge) => [...menge, gast])],
  [[]],
);

export const MODELLPROBEN: readonly Modellprobe[] = [
  {
    modell: 'fehlersuche',
    programm: 'exec(programm)',
    stellungen: bis(1, 8).flatMap((stunden) =>
      (['keiner', 'eingabe', 'verarbeitung', 'ausgabe'] as const).map((fehler) => {
        const { zeilen, ausgabe } = rechnung(stunden, fehler);
        return {
          name: `${stunden}, ${fehler}`,
          vorher: `programm = ${JSON.stringify(zeilen.join('\n'))}`,
          ausgabe: String(ausgabe),
        };
      }),
    ),
  },
  {
    modell: 'tische',
    programm: 'print(personen // plaetze)\nprint(personen % plaetze)',
    stellungen: bis(1, 24).flatMap((personen) =>
      bis(2, 8).map((plaetze) => {
        const { volle, rest } = tischplan(personen, plaetze);
        return {
          name: `${personen}, ${plaetze}`,
          vorher: `personen = ${personen}\nplaetze = ${plaetze}`,
          ausgabe: `${volle}\n${rest}`,
        };
      }),
    ),
  },
  {
    modell: 'treppe',
    programm: [
      'if verbrauch <= grenze_1:',
      '    stufe = name_1',
      'elif verbrauch <= grenze_2:',
      '    stufe = name_2',
      'else:',
      '    stufe = "Hochtarif"',
      'print(stufe)',
    ].join('\n'),
    stellungen: bis(0, 5000, 100).flatMap((verbrauch) =>
      (['eng', 'weit'] as const).map((reihenfolge) => ({
        name: `${verbrauch}, ${reihenfolge}`,
        vorher: [
          `verbrauch = ${verbrauch}`,
          ...STUFEN[reihenfolge].flatMap((stufe, i) => [
            `grenze_${i + 1} = ${stufe.grenze}`,
            `name_${i + 1} = "${stufe.name}"`,
          ]),
        ].join('\n'),
        ausgabe: tarif(verbrauch, reihenfolge),
      })),
    ),
  },
  {
    modell: 'drehtuer',
    // Eine Schleife ohne Abzug endet nie. Nur die Probe bricht sie ab.
    programm: [
      'werte = [guthaben]',
      'while guthaben >= 30:',
      `    if abzug == 0 and len(werte) == ${DREHTUER_GRENZE}:`,
      '        break',
      '    guthaben = guthaben - abzug',
      '    werte.append(guthaben)',
      'print(werte, guthaben >= 30)',
    ].join('\n'),
    stellungen: bis(0, 100, 10).flatMap((guthaben) =>
      bis(0, 50, 10).map((abzug) => {
        const { werte, endlos } = drehtuer(guthaben, abzug);
        return {
          name: `${guthaben}, ${abzug}`,
          vorher: `guthaben = ${guthaben}\nabzug = ${abzug}`,
          ausgabe: `[${werte.join(', ')}] ${endlos ? 'True' : 'False'}`,
        };
      }),
    ),
  },
  {
    modell: 'schliessfaecher',
    programm: `umsaetze = [${UMSAETZE.map((u) => u.betrag).join(', ')}]\nprint(umsaetze[start:stopp])`,
    stellungen: bis(0, 7).flatMap((start) =>
      bis(0, 7).map((stopp) => ({
        name: `${start}:${stopp}`,
        vorher: `start = ${start}\nstopp = ${stopp}`,
        ausgabe: `[${ausschnitt(start, stopp)
          .map((i) => UMSAETZE[i]!.betrag)
          .join(', ')}]`,
      })),
    ),
  },
  {
    modell: 'gaesteliste',
    programm:
      'print(sorted(montag & dienstag))\nprint(sorted(montag | dienstag))\nprint(sorted(montag - dienstag))',
    stellungen: teilmengen.flatMap((montag) =>
      teilmengen.map((dienstag) => ({
        name: `${montag.join('')}, ${dienstag.join('')}`,
        vorher: `montag = set(${alsListe(montag)})\ndienstag = set(${alsListe(dienstag)})`,
        ausgabe: (['&', '|', '-'] as const)
          .map((zeichen) => alsListe(verknuepfe({ montag, dienstag }, zeichen)))
          .join('\n'),
      })),
    ),
  },
  {
    modell: 'automat',
    programm: [
      'def brutto(netto):',
      '    return round(netto * 1.19, 2)',
      'def zeige_brutto(netto):',
      '    print(round(netto * 1.19, 2))',
      'print(brutto(netto))',
      'print(zeige_brutto(netto))',
    ].join('\n'),
    stellungen: bis(10, 100, 10).map((netto) => ({
      name: String(netto),
      vorher: `netto = ${netto}`,
      ausgabe: `${bruttoText(netto)}\n${bruttoText(netto)}\nNone`,
    })),
  },
  {
    modell: 'netz',
    programm: [
      'try:',
      '    zahl = int(text)',
      'except ValueError:',
      '    print("ValueError")',
      'else:',
      '    print(zahl)',
    ].join('\n'),
    stellungen: EINGABEN.map((text) => ({
      name: text === '' ? 'leer' : text,
      vorher: `text = ${JSON.stringify(text)}`,
      ausgabe: weg(text, true).abgestuerzt ? 'ValueError' : String(Number(text)),
    })),
  },
];
