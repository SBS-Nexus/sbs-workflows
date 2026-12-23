import { z } from 'zod';
import {
  besterGrad,
  bewerteDaten,
  bewerteLernrate,
  guenstigsteSchwelle,
  messeKurve,
} from '@/domain/ml/modell';

/**
 * Konfiguration des Modell-Labors (`ML_MODEL`, Stufe 3).
 *
 * Vier Aufgabenarten, jede mit echter Rechnung aus `domain/ml/modell.ts`. Die
 * Prüfung rechnet alle Wahlmöglichkeiten durch: Genau eine Wahl löst die
 * Aufgabe, und das ist die Musterlösung. Die Startwahl löst sie nicht.
 */
const kennung = z.string().regex(/^[a-z0-9-]+$/);

const basis = {
  id: kennung,
  titel: z.string().min(5).max(80),
  auftrag: z.string().min(40).max(500),
  tipp: z.string().min(20).max(300),
  fazit: z.string().min(40).max(400),
};

const punktSchema = z.object({ x: z.number(), y: z.number() }).strict();

const lernrateBasis = z
  .object({
    ...basis,
    art: z.literal('lernrate'),
    ziel: z.number(),
    startGewicht: z.number(),
    schritte: z.number().int().min(3).max(30),
    grenze: z.number().positive(),
    lernraten: z.array(z.number().positive()).min(3).max(8),
    start: z.object({ lernrate: z.number().positive() }).strict(),
  })
  .strict();

const kurveBasis = z
  .object({
    ...basis,
    art: z.literal('kurve'),
    achsen: z.object({ x: z.string().min(3), y: z.string().min(3) }).strict(),
    bereich: z.object({ von: z.number(), bis: z.number() }).strict(),
    grade: z.array(z.number().int().min(1).max(9)).min(3).max(9),
    training: z.array(punktSchema).min(4).max(30),
    validierung: z.array(punktSchema).min(4).max(30),
    test: z.array(punktSchema).min(4).max(30),
    start: z.object({ grad: z.number().int() }).strict(),
  })
  .strict();

const schwelleBasis = z
  .object({
    ...basis,
    art: z.literal('schwelle'),
    bezeichnung: z.object({ positiv: z.string().min(3), negativ: z.string().min(3) }).strict(),
    faelle: z
      .array(
        z.object({ id: kennung, wert: z.number().min(0).max(1), positiv: z.boolean() }).strict(),
      )
      .min(10)
      .max(80),
    schwellen: z.array(z.number().gt(0).lt(1)).min(3).max(9),
    kosten: z
      .object({ fehlalarm: z.number().positive(), uebersehen: z.number().positive() })
      .strict(),
    start: z.object({ schwelle: z.number() }).strict(),
  })
  .strict();

const datenBasis = z
  .object({
    ...basis,
    art: z.literal('daten'),
    gruppen: z
      .array(
        z.object({ id: kennung, name: z.string().min(3), anteil: z.number().gt(0).lt(1) }).strict(),
      )
      .min(2)
      .max(4),
    hoechstfehler: z.number().gt(0).lt(1),
    optionen: z
      .array(
        z
          .object({
            id: kennung,
            titel: z.string().min(5).max(90),
            text: z.string().min(20).max(300),
            fehler: z.record(kennung, z.number().min(0).max(1)),
          })
          .strict(),
      )
      .min(3)
      .max(6),
    start: z.object({ option: kennung }).strict(),
  })
  .strict();

const mitLoesung = {
  lernrate: lernrateBasis.extend({ loesung: z.object({ lernrate: z.number() }).strict() }),
  kurve: kurveBasis.extend({ loesung: z.object({ grad: z.number().int() }).strict() }),
  schwelle: schwelleBasis.extend({ loesung: z.object({ schwelle: z.number() }).strict() }),
  daten: datenBasis.extend({ loesung: z.object({ option: kennung }).strict() }),
};

const aufgabeSchema = z.discriminatedUnion('art', [
  mitLoesung.lernrate,
  mitLoesung.kurve,
  mitLoesung.schwelle,
  mitLoesung.daten,
]);

type Aufgabe = z.infer<typeof aufgabeSchema>;
type Melde = (path: (string | number)[], message: string) => void;

const eindeutig = (werte: readonly (string | number)[]): boolean =>
  new Set(werte).size === werte.length;

/** Welche Wahl die Aufgabe löst. Genau eine soll es sein. */
function loesendeWahlen(aufgabe: Aufgabe): (string | number)[] {
  switch (aufgabe.art) {
    case 'lernrate':
      return aufgabe.lernraten.filter((r) => bewerteLernrate(aufgabe, r).geloest);
    case 'kurve': {
      const bester = besterGrad(aufgabe);
      return bester === null ? [] : [bester];
    }
    case 'schwelle': {
      const beste = guenstigsteSchwelle(aufgabe);
      return beste === null ? [] : [beste];
    }
    case 'daten':
      return aufgabe.optionen.filter((o) => bewerteDaten(aufgabe, o.id)?.geloest).map((o) => o.id);
  }
}

function wahlVon(aufgabe: Aufgabe, feld: 'start' | 'loesung'): string | number {
  switch (aufgabe.art) {
    case 'lernrate':
      return aufgabe[feld].lernrate;
    case 'kurve':
      return aufgabe[feld].grad;
    case 'schwelle':
      return aufgabe[feld].schwelle;
    case 'daten':
      return aufgabe[feld].option;
  }
}

function wahlmoeglichkeiten(aufgabe: Aufgabe): readonly (string | number)[] {
  switch (aufgabe.art) {
    case 'lernrate':
      return aufgabe.lernraten;
    case 'kurve':
      return aufgabe.grade;
    case 'schwelle':
      return aufgabe.schwellen;
    case 'daten':
      return aufgabe.optionen.map((o) => o.id);
  }
}

/** Prüfungen, die nur für eine Art gelten. Gibt `false` zurück, wenn nicht weiter gerechnet werden kann. */
function pruefeArt(aufgabe: Aufgabe, melde: Melde): boolean {
  switch (aufgabe.art) {
    case 'lernrate':
      return true;
    case 'kurve': {
      const { von, bis } = aufgabe.bereich;
      if (!(von < bis)) {
        melde(['bereich'], 'Der Bereich braucht von < bis.');
        return false;
      }
      const alle = [...aufgabe.training, ...aufgabe.validierung, ...aufgabe.test];
      if (alle.some((p) => p.x < von || p.x > bis)) {
        melde(['bereich'], 'Ein Punkt liegt außerhalb des Bereichs.');
      }
      const verschieden = new Set(aufgabe.training.map((p) => p.x)).size;
      if (aufgabe.grade.some((g) => g >= verschieden)) {
        melde(['grade'], 'Ein Grad braucht mehr verschiedene Trainingspunkte, als es gibt.');
        return false;
      }
      if (aufgabe.grade.some((g, i) => i > 0 && g <= aufgabe.grade[i - 1]!)) {
        melde(['grade'], 'Die Grade steigen nicht streng an.');
      }
      try {
        for (const g of aufgabe.grade) messeKurve(aufgabe, g);
      } catch {
        melde(['grade'], 'Eine Kurve lässt sich nicht berechnen.');
        return false;
      }
      return true;
    }
    case 'schwelle': {
      if (!eindeutig(aufgabe.faelle.map((f) => f.id))) melde(['faelle'], 'Doppelte Fallkennung.');
      if (!aufgabe.faelle.some((f) => f.positiv) || aufgabe.faelle.every((f) => f.positiv)) {
        melde(['faelle'], 'Es braucht Fälle beider Arten.');
      }
      return true;
    }
    case 'daten': {
      const ids = aufgabe.gruppen.map((g) => g.id);
      if (!eindeutig(ids)) melde(['gruppen'], 'Doppelte Gruppenkennung.');
      const summe = aufgabe.gruppen.reduce((s, g) => s + g.anteil, 0);
      if (Math.abs(summe - 1) > 1e-9) melde(['gruppen'], 'Die Anteile ergeben zusammen nicht 1.');
      if (!eindeutig(aufgabe.optionen.map((o) => o.id))) {
        melde(['optionen'], 'Doppelte Optionskennung.');
      }
      for (const [j, o] of aufgabe.optionen.entries()) {
        const fuer = Object.keys(o.fehler).sort();
        if (fuer.join() !== [...ids].sort().join()) {
          melde(['optionen', j, 'fehler'], 'Jede Option braucht genau einen Wert je Gruppe.');
        }
      }
      return true;
    }
  }
}

export const mlModellConfigSchema = z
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
      if (!moeglich.includes(loesung))
        melde(['loesung'], 'Die Musterlösung steht nicht zur Auswahl.');
      if (!pruefeArt(aufgabe, melde)) continue;

      const loesend = loesendeWahlen(aufgabe);
      if (loesend.length !== 1) {
        melde([], `Genau eine Wahl soll lösen, es sind ${loesend.length}.`);
      }
      if (!loesend.includes(loesung))
        melde(['loesung'], 'Die Musterlösung löst die Aufgabe nicht.');
      if (loesend.includes(start)) melde(['start'], 'Die Startwahl löst die Aufgabe bereits.');
    }
  });

export type MlModellConfig = z.infer<typeof mlModellConfigSchema>;

/** Was der Browser bekommt: alles außer den Musterlösungen. */
export const mlModellClientConfigSchema = z
  .object({
    betriebsart: z.literal('offline-deterministisch'),
    aufgaben: z
      .array(z.discriminatedUnion('art', [lernrateBasis, kurveBasis, schwelleBasis, datenBasis]))
      .min(2)
      .max(6),
  })
  .strict();

export type MlModellClientConfig = z.infer<typeof mlModellClientConfigSchema>;
export type MlModellAufgabe = MlModellClientConfig['aufgaben'][number];

export function toMlModellClientConfig(value: unknown): MlModellClientConfig {
  const cfg = mlModellConfigSchema.parse(value);
  return mlModellClientConfigSchema.parse({
    betriebsart: cfg.betriebsart,
    aufgaben: cfg.aufgaben.map((aufgabe) =>
      Object.fromEntries(Object.entries(aufgabe).filter(([feld]) => feld !== 'loesung')),
    ),
  });
}
