import { z } from 'zod';
import { frage, ROLLEN } from '@/domain/ki-api/simulator';

/**
 * Konfiguration des KI-API-Labors (`AI_API`).
 *
 * Wie beim HTTP-Labor spielt die Prüfung Startanfrage und Musterlösung durch:
 * Der Start darf die Aufgabe nicht lösen, die Musterlösung muss es tun. Bei
 * Aufgaben mit Kostenrahmen muss außerdem das Weglassen nötig sein: Mit allen
 * Bausteinen darf kein Modell im Rahmen bleiben, sonst wäre die Aufgabe ohne
 * die gemeinte Entscheidung lösbar.
 */
const kennung = z.string().regex(/^[a-z0-9-]+$/);

const modellantwortSchema = z
  .object({ text: z.string().min(10).max(1200), token: z.number().int().min(1).max(4000) })
  .strict();

const modellSchema = z
  .object({
    id: kennung,
    name: z.string().min(3),
    preisEingabe: z.number().positive(),
    preisAusgabe: z.number().positive(),
  })
  .strict();

const bausteinSchema = z
  .object({
    id: kennung,
    rolle: z.enum(ROLLEN),
    titel: z.string().min(5).max(80),
    text: z.string().min(5).max(400),
    token: z.number().int().min(1).max(200_000),
    fest: z.boolean(),
  })
  .strict();

const anfrageSchema = z
  .object({
    modell: kennung,
    maxToken: z.number().int().min(1),
    mitgeschickt: z.array(kennung),
  })
  .strict();

const aufgabeBasis = z
  .object({
    id: kennung,
    titel: z.string().min(5),
    auftrag: z.string().min(40),
    tipp: z.string().min(20),
    fazit: z.string().min(40),
    bausteine: z.array(bausteinSchema).min(2).max(8),
    bedarf: z.array(
      z
        .object({
          einerVon: z.array(kennung).min(1),
          antwort: modellantwortSchema,
          hinweis: z.string().min(20),
        })
        .strict(),
    ),
    antwort: modellantwortSchema,
    zuSchwach: z.array(
      z
        .object({ modell: kennung, antwort: modellantwortSchema, hinweis: z.string().min(20) })
        .strict(),
    ),
    budget: z.number().positive().optional(),
    start: anfrageSchema,
  })
  .strict();

const grundlage = {
  betriebsart: z.literal('offline-deterministisch'),
  modelle: z.array(modellSchema).min(2).max(4),
  obergrenzen: z.array(z.number().int().min(1).max(8000)).min(2).max(6),
};

export const kiApiConfigSchema = z
  .object({
    ...grundlage,
    aufgaben: z
      .array(aufgabeBasis.extend({ loesung: anfrageSchema }))
      .min(2)
      .max(8),
  })
  .strict()
  .superRefine((cfg, ctx) => {
    const melde = (path: (string | number)[], message: string): void => {
      ctx.addIssue({ code: 'custom', path, message });
    };
    const eindeutig = (werte: readonly string[]): boolean => new Set(werte).size === werte.length;

    if (!eindeutig(cfg.modelle.map((m) => m.id))) melde(['modelle'], 'Doppelte Modellkennung.');
    if (!eindeutig(cfg.aufgaben.map((a) => a.id))) {
      melde(['aufgaben'], 'Doppelte Aufgabenkennung.');
    }

    for (const [i, aufgabe] of cfg.aufgaben.entries()) {
      const ort = (...rest: (string | number)[]): (string | number)[] => ['aufgaben', i, ...rest];
      const ids = aufgabe.bausteine.map((b) => b.id);
      const waehlbar = aufgabe.bausteine.filter((b) => !b.fest).map((b) => b.id);
      if (!eindeutig(ids)) melde(ort('bausteine'), 'Doppelte Bausteinkennung.');

      for (const [j, bedarf] of aufgabe.bedarf.entries()) {
        if (bedarf.einerVon.some((id) => !waehlbar.includes(id))) {
          melde(ort('bedarf', j), 'Der Bedarf nennt einen Baustein, den niemand wählen kann.');
        }
      }
      for (const [j, schwach] of aufgabe.zuSchwach.entries()) {
        if (!cfg.modelle.some((m) => m.id === schwach.modell)) {
          melde(ort('zuSchwach', j), 'Unbekanntes Modell.');
        }
      }
      for (const feld of ['start', 'loesung'] as const) {
        const anfrage = aufgabe[feld];
        if (!cfg.modelle.some((m) => m.id === anfrage.modell)) {
          melde(ort(feld, 'modell'), 'Unbekanntes Modell.');
        }
        if (!cfg.obergrenzen.includes(anfrage.maxToken)) {
          melde(ort(feld, 'maxToken'), 'Diese Obergrenze steht nicht zur Auswahl.');
        }
        if (anfrage.mitgeschickt.some((id) => !waehlbar.includes(id))) {
          melde(ort(feld, 'mitgeschickt'), 'Unbekannter oder fester Baustein.');
        }
      }

      if (frage(cfg.modelle, aufgabe, aufgabe.start)?.geloest) {
        melde(ort('start'), 'Die Startanfrage löst die Aufgabe bereits.');
      }
      if (!frage(cfg.modelle, aufgabe, aufgabe.loesung)?.geloest) {
        melde(ort('loesung'), 'Die Musterlösung löst die Aufgabe nicht.');
      }
      if (aufgabe.budget !== undefined) {
        const ohneWeglassen = cfg.modelle.some(
          (m) =>
            frage(cfg.modelle, aufgabe, {
              modell: m.id,
              maxToken: Math.max(...cfg.obergrenzen),
              mitgeschickt: waehlbar,
            })?.geloest,
        );
        if (ohneWeglassen) {
          melde(ort('budget'), 'Der Kostenrahmen ist auch ohne Weglassen eingehalten.');
        }
      }
    }
  });

export type KiApiConfig = z.infer<typeof kiApiConfigSchema>;

/** Was der Browser bekommt: alles außer den Musterlösungen. */
export const kiApiClientConfigSchema = z
  .object({ ...grundlage, aufgaben: z.array(aufgabeBasis).min(2).max(8) })
  .strict();

export type KiApiClientConfig = z.infer<typeof kiApiClientConfigSchema>;

export function toKiApiClientConfig(value: unknown): KiApiClientConfig {
  const cfg = kiApiConfigSchema.parse(value);
  return kiApiClientConfigSchema.parse({
    betriebsart: cfg.betriebsart,
    modelle: cfg.modelle,
    obergrenzen: cfg.obergrenzen,
    aufgaben: cfg.aufgaben.map((aufgabe) =>
      Object.fromEntries(Object.entries(aufgabe).filter(([feld]) => feld !== 'loesung')),
    ),
  });
}
