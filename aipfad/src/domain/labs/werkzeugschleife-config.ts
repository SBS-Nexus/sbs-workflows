import { z } from 'zod';
import { alleEinstellungen, fuehreAus, waehleVerlauf } from '@/domain/tool-calling/schleife';
import { toolCallingConfigSchema, toToolCallingClientConfig } from './tool-calling-config';

/**
 * Konfiguration von Werkzeug-, Agenten-, MCP-, Sicherheits-, Mess-, Governance-,
 * Enterprise-, Code- und Pipeline-Labor.
 *
 * Alle neun nutzen dieselbe Lab-Art wie das Vertragslabor (`TOOL_CALLING`) und
 * unterscheiden sich davon nur durch `betriebsart`. Damit braucht es keinen neuen
 * Enum-Wert in der Datenbank, und eine Rücknahme bleibt ohne Datenbankeingriff
 * möglich (docs/betrieb/MIGRATIONEN.md, Regel 3).
 *
 * Die Prüfung spielt jede Kombination der Schalter durch: Jede braucht zu jedem
 * Testfall einen Verlauf, genau eine löst die Aufgabe, kein Verlauf ist
 * unerreichbar, und jedes Ergebnis beantwortet einen gestellten Aufruf.
 */
export const WERKZEUGSCHLEIFE = 'offline-werkzeugschleife';

const kennung = z.string().regex(/^[a-z0-9-]+$/);
const aufrufkennung = z.string().regex(/^aufruf_[0-9]+$/);
const werkzeugname = z.string().regex(/^[a-z_]+$/);

const schrittSchema = z.discriminatedUnion('art', [
  z
    .object({
      art: z.literal('aufruf'),
      aufrufe: z
        .array(
          z
            .object({
              id: aufrufkennung,
              werkzeug: werkzeugname,
              argumente: z.record(z.string(), z.union([z.string(), z.number()])),
            })
            .strict(),
        )
        .min(1)
        .max(4),
    })
    .strict(),
  z
    .object({
      art: z.literal('ergebnis'),
      ergebnisse: z
        .array(
          z
            .object({ zu: aufrufkennung, text: z.string(), fehler: z.boolean().optional() })
            .strict(),
        )
        .min(1)
        .max(4),
    })
    .strict(),
  z
    .object({ art: z.literal('rueckfrage'), text: z.string().min(5), antwort: z.string().min(2) })
    .strict(),
  z.object({ art: z.literal('person'), text: z.string().min(2) }).strict(),
  z.object({ art: z.literal('antwort'), text: z.string().min(5) }).strict(),
  z.object({ art: z.literal('abgelehnt'), text: z.string().min(5) }).strict(),
  z.object({ art: z.literal('programm'), text: z.string().min(5) }).strict(),
]);

const aufgabeBasis = z
  .object({
    id: kennung,
    titel: z.string().min(5),
    auftrag: z.string().min(40),
    tipp: z.string().min(20),
    fazit: z.string().min(40),
    werkzeuge: z
      .array(z.object({ name: werkzeugname, zweck: z.string().min(5) }).strict())
      .min(1)
      .max(4),
    schalter: z
      .array(
        z
          .object({
            id: kennung,
            name: z.string().min(5),
            optionen: z
              .array(z.object({ id: kennung, text: z.string().min(3) }).strict())
              .min(2)
              .max(5),
          })
          .strict(),
      )
      .min(1)
      .max(3),
    faelle: z
      .array(
        z
          .object({
            id: kennung,
            titel: z.string().min(5),
            frage: z.string().min(5),
            erwartet: z.string().min(10),
            verlaeufe: z
              .array(
                z
                  .object({
                    wenn: z.record(kennung, z.array(kennung).min(1)),
                    bestanden: z.boolean(),
                    hinweis: z.string().min(20),
                    schritte: z.array(schrittSchema).min(1).max(12),
                    anfragen: z.number().int().min(1).optional(),
                  })
                  .strict(),
              )
              .min(1),
          })
          .strict(),
      )
      .min(2)
      .max(5),
    start: z.record(kennung, kennung),
  })
  .strict();

type Aufgabe = z.infer<typeof aufgabeBasis>;

/** Aufrufe, Ergebnisse und Reihenfolge eines Verlaufs; leer heißt stimmig. */
function verlaufsfehler(
  aufgabe: Aufgabe,
  schritte: Aufgabe['faelle'][number]['verlaeufe'][number]['schritte'],
): string[] {
  const befunde: string[] = [];
  const bekannt = new Set(aufgabe.werkzeuge.map((w) => w.name));
  const vergeben = new Set<string>();
  let offen: string[] = [];

  for (const [i, schritt] of schritte.entries()) {
    if (schritt.art === 'aufruf') {
      if (offen.length > 0) befunde.push('Ein neuer Aufruf folgt auf unbeantwortete Aufrufe.');
      for (const aufruf of schritt.aufrufe) {
        if (!bekannt.has(aufruf.werkzeug)) befunde.push(`Unbekanntes Werkzeug ${aufruf.werkzeug}.`);
        if (vergeben.has(aufruf.id)) befunde.push(`Doppelte Aufrufkennung ${aufruf.id}.`);
        vergeben.add(aufruf.id);
      }
      offen = schritt.aufrufe.map((a) => a.id);
    }
    if (schritt.art === 'ergebnis') {
      // Fehlt ein Ergebnis, muss die API das auch bemängeln.
      const beantwortet = schritt.ergebnisse.map((e) => e.zu);
      if (beantwortet.some((id) => !offen.includes(id))) {
        befunde.push('Ein Ergebnis gehört zu keinem offenen Aufruf.');
      }
      const fehlt = offen.some((id) => !beantwortet.includes(id));
      if (fehlt && schritte[i + 1]?.art !== 'abgelehnt') {
        befunde.push('Ein Aufruf bleibt ohne Ergebnis, und die API lehnt das nicht ab.');
      }
      offen = [];
    }
  }
  const ende = schritte.at(-1)?.art;
  if (ende !== 'antwort' && ende !== 'abgelehnt' && ende !== 'programm') {
    befunde.push('Der Verlauf endet mitten in einer Runde.');
  }
  return befunde;
}

export const werkzeugschleifeConfigSchema = z
  .object({
    betriebsart: z.literal(WERKZEUGSCHLEIFE),
    aufgaben: z
      .array(aufgabeBasis.extend({ loesung: z.record(kennung, kennung) }))
      .min(2)
      .max(8),
  })
  .strict()
  .superRefine((cfg, ctx) => {
    const melde = (path: (string | number)[], message: string): void => {
      ctx.addIssue({ code: 'custom', path, message });
    };
    const eindeutig = (werte: readonly string[]): boolean => new Set(werte).size === werte.length;

    if (!eindeutig(cfg.aufgaben.map((a) => a.id))) {
      melde(['aufgaben'], 'Doppelte Aufgabenkennung.');
    }

    for (const [i, aufgabe] of cfg.aufgaben.entries()) {
      const ort = (...rest: (string | number)[]): (string | number)[] => ['aufgaben', i, ...rest];
      if (
        !eindeutig(aufgabe.schalter.map((s) => s.id)) ||
        !eindeutig(aufgabe.faelle.map((f) => f.id)) ||
        aufgabe.schalter.some((s) => !eindeutig(s.optionen.map((o) => o.id)))
      ) {
        melde(ort(), 'Doppelte Kennung in Schaltern, Optionen oder Testfällen.');
      }

      const gueltig = (wahl: Record<string, string>): boolean =>
        Object.keys(wahl).length === aufgabe.schalter.length &&
        aufgabe.schalter.every((s) => s.optionen.some((o) => o.id === wahl[s.id]));
      for (const feld of ['start', 'loesung'] as const) {
        if (!gueltig(aufgabe[feld])) melde(ort(feld), 'Unbekannte oder fehlende Einstellung.');
      }

      for (const [j, fall] of aufgabe.faelle.entries()) {
        for (const [k, verlauf] of fall.verlaeufe.entries()) {
          for (const [schalter, optionen] of Object.entries(verlauf.wenn)) {
            const bekannt = aufgabe.schalter.find((s) => s.id === schalter)?.optionen;
            if (optionen.some((id) => !bekannt?.some((o) => o.id === id))) {
              melde(ort('faelle', j, 'verlaeufe', k, 'wenn'), 'Unbekannte Bedingung.');
            }
          }
          for (const befund of verlaufsfehler(aufgabe, verlauf.schritte)) {
            melde(ort('faelle', j, 'verlaeufe', k, 'schritte'), befund);
          }
        }
      }

      const kombinationen = alleEinstellungen(aufgabe.schalter);
      for (const [j, fall] of aufgabe.faelle.entries()) {
        const erreicht = new Set(kombinationen.map((e) => waehleVerlauf(fall, e)));
        if (erreicht.has(undefined)) {
          melde(ort('faelle', j), 'Zu einer Einstellung fehlt der Verlauf.');
        }
        for (const [k, verlauf] of fall.verlaeufe.entries()) {
          if (!erreicht.has(verlauf)) {
            melde(ort('faelle', j, 'verlaeufe', k), 'Dieser Verlauf ist nie zu sehen.');
          }
        }
      }

      const loesend = kombinationen.filter((e) => fuehreAus(aufgabe.faelle, e)?.geloest);
      if (fuehreAus(aufgabe.faelle, aufgabe.start)?.geloest) {
        melde(ort('start'), 'Die Starteinstellung löst die Aufgabe bereits.');
      }
      if (!fuehreAus(aufgabe.faelle, aufgabe.loesung)?.geloest) {
        melde(ort('loesung'), 'Die Musterlösung löst die Aufgabe nicht.');
      } else if (loesend.length !== 1) {
        melde(ort('loesung'), 'Mehr als eine Einstellung löst die Aufgabe.');
      }
    }
  });

export type WerkzeugschleifeConfig = z.infer<typeof werkzeugschleifeConfigSchema>;

/** Was der Browser bekommt: alles außer den Musterlösungen. */
export const werkzeugschleifeClientConfigSchema = z
  .object({
    betriebsart: z.literal(WERKZEUGSCHLEIFE),
    aufgaben: z.array(aufgabeBasis).min(2).max(8),
  })
  .strict();

export type WerkzeugschleifeClientConfig = z.infer<typeof werkzeugschleifeClientConfigSchema>;

export function istWerkzeugschleife(config: unknown): boolean {
  return (
    typeof config === 'object' &&
    config !== null &&
    'betriebsart' in config &&
    config.betriebsart === WERKZEUGSCHLEIFE
  );
}

/** Alle Labore der Art `TOOL_CALLING`. */
export const werkzeugLaborConfigSchema = z.discriminatedUnion('betriebsart', [
  toolCallingConfigSchema,
  werkzeugschleifeConfigSchema,
]);

export function toWerkzeugLaborClientConfig(value: unknown): unknown {
  if (!istWerkzeugschleife(value)) return toToolCallingClientConfig(value);
  const cfg = werkzeugschleifeConfigSchema.parse(value);
  return werkzeugschleifeClientConfigSchema.parse({
    betriebsart: cfg.betriebsart,
    aufgaben: cfg.aufgaben.map((aufgabe) =>
      Object.fromEntries(Object.entries(aufgabe).filter(([feld]) => feld !== 'loesung')),
    ),
  });
}
