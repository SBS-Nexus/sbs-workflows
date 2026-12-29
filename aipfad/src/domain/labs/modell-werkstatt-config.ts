import { z } from 'zod';
import {
  bewerteAdapter,
  bewerteMehrheit,
  bewerteSpeicher,
  bewerteStelle,
} from '@/domain/fortgeschritten/werkstatt';

/**
 * Konfiguration der Modell-Werkstatt (`MODEL_WORKSHOP`, Stufe 19).
 *
 * Vier Aufgabenarten, jede mit echter Rechnung aus
 * `domain/fortgeschritten/werkstatt.ts`. Die Prüfung rechnet alle
 * Wahlmöglichkeiten durch: Genau eine Wahl löst die Aufgabe, und das ist die
 * Musterlösung. Die Startwahl löst sie nicht.
 */
const kennung = z.string().regex(/^[a-z0-9-]+$/);
const anzahl = z.number().int().positive();

const basis = {
  id: kennung,
  titel: z.string().min(5).max(80),
  auftrag: z.string().min(40).max(500),
  tipp: z.string().min(20).max(300),
  fazit: z.string().min(40).max(400),
};

const adapterBasis = z
  .object({
    ...basis,
    art: z.literal('adapter'),
    breite: anzahl.max(100_000),
    faelle: anzahl.max(10_000),
    ziel: anzahl,
    raenge: z
      .array(z.object({ rang: anzahl, treffer: z.number().int().min(0) }).strict())
      .min(3)
      .max(8),
    start: z.object({ rang: anzahl }).strict(),
  })
  .strict();

const speicherBasis = z
  .object({
    ...basis,
    art: z.literal('speicher'),
    milliardenGewichte: z.number().positive().max(10_000),
    zuschlagGb: z.number().min(0),
    kartenGb: z.number().positive(),
    faelle: anzahl.max(10_000),
    ziel: anzahl,
    stufen: z
      .array(z.object({ bits: anzahl.max(32), treffer: z.number().int().min(0) }).strict())
      .min(3)
      .max(6),
    start: z.object({ bits: anzahl }).strict(),
  })
  .strict();

const mehrheitBasis = z
  .object({
    ...basis,
    art: z.literal('mehrheit'),
    richtig: z.string().min(1).max(40),
    tokenJeLauf: anzahl,
    laeufe: z.array(z.string().min(1).max(40)).min(3).max(21),
    anzahlen: z.array(anzahl).min(3).max(8),
    start: z.object({ anzahl }).strict(),
  })
  .strict();

const stelleBasis = z
  .object({
    ...basis,
    art: z.literal('stelle'),
    seiten: anzahl.min(3).max(30),
    faelle: anzahl.max(10_000),
    ziel: anzahl,
    treffer: z.array(z.number().int().min(0)).min(3).max(30),
    start: z.object({ stelle: anzahl }).strict(),
  })
  .strict();

const mitLoesung = {
  adapter: adapterBasis.extend({ loesung: z.object({ rang: anzahl }).strict() }),
  speicher: speicherBasis.extend({ loesung: z.object({ bits: anzahl }).strict() }),
  mehrheit: mehrheitBasis.extend({ loesung: z.object({ anzahl }).strict() }),
  stelle: stelleBasis.extend({ loesung: z.object({ stelle: anzahl }).strict() }),
};

const aufgabeSchema = z.discriminatedUnion('art', [
  mitLoesung.adapter,
  mitLoesung.speicher,
  mitLoesung.mehrheit,
  mitLoesung.stelle,
]);

type Aufgabe = z.infer<typeof aufgabeSchema>;
type Melde = (path: (string | number)[], message: string) => void;

const eindeutig = (werte: readonly (string | number)[]): boolean =>
  new Set(werte).size === werte.length;

const steigt = (werte: readonly number[]): boolean =>
  werte.every((w, i) => i === 0 || w > werte[i - 1]!);

function wahlmoeglichkeiten(aufgabe: Aufgabe): readonly number[] {
  switch (aufgabe.art) {
    case 'adapter':
      return aufgabe.raenge.map((r) => r.rang);
    case 'speicher':
      return aufgabe.stufen.map((s) => s.bits);
    case 'mehrheit':
      return aufgabe.anzahlen;
    case 'stelle':
      return aufgabe.treffer.map((_, i) => i + 1);
  }
}

function wahlVon(aufgabe: Aufgabe, feld: 'start' | 'loesung'): number {
  switch (aufgabe.art) {
    case 'adapter':
      return aufgabe[feld].rang;
    case 'speicher':
      return aufgabe[feld].bits;
    case 'mehrheit':
      return aufgabe[feld].anzahl;
    case 'stelle':
      return aufgabe[feld].stelle;
  }
}

function loest(aufgabe: Aufgabe, wahl: number): boolean {
  switch (aufgabe.art) {
    case 'adapter':
      return bewerteAdapter(aufgabe, wahl)?.geloest ?? false;
    case 'speicher':
      return bewerteSpeicher(aufgabe, wahl)?.geloest ?? false;
    case 'mehrheit':
      return bewerteMehrheit(aufgabe, wahl)?.geloest ?? false;
    case 'stelle':
      return bewerteStelle(aufgabe, wahl)?.geloest ?? false;
  }
}

/** Prüfungen, die nur für eine Art gelten. */
function pruefeArt(aufgabe: Aufgabe, melde: Melde): void {
  switch (aufgabe.art) {
    case 'adapter':
      if (!steigt(aufgabe.raenge.map((r) => r.rang))) {
        melde(['raenge'], 'Die Ränge steigen nicht streng an.');
      }
      if (aufgabe.raenge.some((r) => r.treffer > aufgabe.faelle)) {
        melde(['raenge'], 'Mehr Treffer als Fälle.');
      }
      if (aufgabe.ziel > aufgabe.faelle) melde(['ziel'], 'Das Ziel liegt über der Zahl der Fälle.');
      return;
    case 'speicher':
      if (!steigt([...aufgabe.stufen.map((s) => s.bits)].reverse())) {
        melde(['stufen'], 'Die Bits fallen nicht streng.');
      }
      if (aufgabe.stufen.some((s) => s.treffer > aufgabe.faelle)) {
        melde(['stufen'], 'Mehr Treffer als Fälle.');
      }
      if (aufgabe.ziel > aufgabe.faelle) melde(['ziel'], 'Das Ziel liegt über der Zahl der Fälle.');
      return;
    case 'mehrheit':
      if (!steigt(aufgabe.anzahlen)) melde(['anzahlen'], 'Die Anzahlen steigen nicht streng an.');
      if (aufgabe.anzahlen.some((n) => n > aufgabe.laeufe.length)) {
        melde(['anzahlen'], 'Eine Anzahl braucht mehr Läufe, als es gibt.');
      }
      if (!aufgabe.laeufe.includes(aufgabe.richtig)) {
        melde(['richtig'], 'Die richtige Antwort kommt in keinem Lauf vor.');
      }
      return;
    case 'stelle':
      if (aufgabe.treffer.length !== aufgabe.seiten) {
        melde(['treffer'], 'Es braucht genau einen Wert je Seite.');
      }
      if (aufgabe.treffer.some((t) => t > aufgabe.faelle)) {
        melde(['treffer'], 'Mehr Treffer als Fälle.');
      }
      if (aufgabe.ziel > aufgabe.faelle) melde(['ziel'], 'Das Ziel liegt über der Zahl der Fälle.');
      return;
  }
}

export const modellWerkstattConfigSchema = z
  .object({
    betriebsart: z.literal('offline-deterministisch'),
    aufgaben: z.array(aufgabeSchema).min(2).max(6),
  })
  .strict()
  .superRefine((cfg, ctx) => {
    if (!eindeutig(cfg.aufgaben.map((a) => a.id))) {
      ctx.addIssue({ code: 'custom', path: ['aufgaben'], message: 'Doppelte Aufgabenkennung.' });
    }
    for (const [i, aufgabe] of cfg.aufgaben.entries()) {
      const melde: Melde = (path, message) =>
        ctx.addIssue({ code: 'custom', path: ['aufgaben', i, ...path], message });
      const moeglich = wahlmoeglichkeiten(aufgabe);
      if (!eindeutig(moeglich)) melde([], 'Eine Wahlmöglichkeit steht doppelt da.');
      const start = wahlVon(aufgabe, 'start');
      const loesung = wahlVon(aufgabe, 'loesung');
      if (!moeglich.includes(start)) melde(['start'], 'Die Startwahl steht nicht zur Auswahl.');
      if (!moeglich.includes(loesung)) {
        melde(['loesung'], 'Die Musterlösung steht nicht zur Auswahl.');
      }
      pruefeArt(aufgabe, melde);

      const loesend = moeglich.filter((w) => loest(aufgabe, w));
      if (loesend.length !== 1) melde([], `Genau eine Wahl soll lösen, es sind ${loesend.length}.`);
      if (!loesend.includes(loesung))
        melde(['loesung'], 'Die Musterlösung löst die Aufgabe nicht.');
      if (loesend.includes(start)) melde(['start'], 'Die Startwahl löst die Aufgabe bereits.');
    }
  });

export type ModellWerkstattConfig = z.infer<typeof modellWerkstattConfigSchema>;

/** Was der Browser bekommt: alles außer den Musterlösungen. */
export const modellWerkstattClientConfigSchema = z
  .object({
    betriebsart: z.literal('offline-deterministisch'),
    aufgaben: z
      .array(z.discriminatedUnion('art', [adapterBasis, speicherBasis, mehrheitBasis, stelleBasis]))
      .min(2)
      .max(6),
  })
  .strict();

export type ModellWerkstattClientConfig = z.infer<typeof modellWerkstattClientConfigSchema>;
export type ModellWerkstattAufgabe = ModellWerkstattClientConfig['aufgaben'][number];

export function toModellWerkstattClientConfig(value: unknown): ModellWerkstattClientConfig {
  const cfg = modellWerkstattConfigSchema.parse(value);
  return modellWerkstattClientConfigSchema.parse({
    betriebsart: cfg.betriebsart,
    aufgaben: cfg.aufgaben.map((aufgabe) =>
      Object.fromEntries(Object.entries(aufgabe).filter(([feld]) => feld !== 'loesung')),
    ),
  });
}
