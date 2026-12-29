import { z } from 'zod';
import {
  INHALTSTYPEN,
  METHODEN,
  neuerVerlauf,
  SCHLUESSEL,
  sende,
  zerlegeZiel,
} from '@/domain/http-api/simulator';

/**
 * Konfiguration des HTTP-Labors (`HTTP_API`).
 *
 * Jede Aufgabe bringt eine Startanfrage, ein Ziel und eine Musterlösung mit.
 * Die Prüfung spielt beides im Simulator durch: Die Startanfrage darf die
 * Aufgabe nicht schon lösen, die Musterlösung muss es tun. Eine unlösbare
 * Aufgabe scheitert damit im Build und nicht erst vor einer lernenden Person.
 */
const anfrageSchema = z
  .object({
    methode: z.enum(METHODEN),
    ziel: z.string().min(1).max(200),
    schluessel: z.enum(SCHLUESSEL),
    inhaltstyp: z.enum(INHALTSTYPEN),
    body: z.string().max(1000),
  })
  .strict();

const auftragSchema = z
  .object({
    id: z.number().int().min(1),
    titel: z.string().min(3).max(80),
    prioritaet: z.enum(['normal', 'hoch']),
    status: z.enum(['offen', 'erledigt']),
  })
  .strict();

const zielSchema = z.discriminatedUnion('art', [
  z
    .object({
      art: z.literal('antwort'),
      methode: z.enum(METHODEN),
      pfad: z.string().regex(/^\/v1\//),
      query: z.record(z.string(), z.string()).optional(),
      felder: z.record(z.string(), z.string()).optional(),
      status: z.number().int().min(200).max(599),
    })
    .strict(),
  z.object({ art: z.literal('genau-einmal'), titel: z.string().min(3) }).strict(),
]);

const aufgabeBasis = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    titel: z.string().min(5),
    auftrag: z.string().min(40),
    tipp: z.string().min(20),
    fazit: z.string().min(40),
    start: anfrageSchema,
    ziel: zielSchema,
  })
  .strict();

export const httpApiConfigSchema = z
  .object({
    betriebsart: z.literal('offline-deterministisch'),
    startbestand: z.array(auftragSchema).min(2).max(12),
    aufgaben: z
      .array(aufgabeBasis.extend({ loesung: z.array(anfrageSchema).min(1).max(6) }))
      .min(2)
      .max(8),
  })
  .strict()
  .superRefine((cfg, ctx) => {
    const doppelt = (werte: readonly (string | number)[]): number =>
      werte.findIndex((wert, i) => werte.indexOf(wert) !== i);

    const bestandDoppelt = doppelt(cfg.startbestand.map((a) => a.id));
    if (bestandDoppelt >= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['startbestand', bestandDoppelt, 'id'],
        message: 'Doppelte Auftragsnummer.',
      });
    }
    const aufgabeDoppelt = doppelt(cfg.aufgaben.map((a) => a.id));
    if (aufgabeDoppelt >= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['aufgaben', aufgabeDoppelt, 'id'],
        message: 'Doppelte Aufgabenkennung.',
      });
    }

    for (const [i, aufgabe] of cfg.aufgaben.entries()) {
      if (zerlegeZiel(aufgabe.start.ziel) === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['aufgaben', i, 'start', 'ziel'],
          message: 'Die Startanfrage hat keine Adresse dieser API.',
        });
      }
      if (sende(aufgabe.ziel, neuerVerlauf(cfg.startbestand), aufgabe.start).geloest) {
        ctx.addIssue({
          code: 'custom',
          path: ['aufgaben', i, 'start'],
          message: 'Die Startanfrage löst die Aufgabe bereits.',
        });
      }
      let verlauf = neuerVerlauf(cfg.startbestand);
      let geloest = false;
      for (const anfrage of aufgabe.loesung) {
        const schritt = sende(aufgabe.ziel, verlauf, anfrage);
        verlauf = schritt.verlauf;
        geloest = schritt.geloest;
      }
      if (!geloest) {
        ctx.addIssue({
          code: 'custom',
          path: ['aufgaben', i, 'loesung'],
          message: 'Die Musterlösung löst die Aufgabe nicht.',
        });
      }
    }
  });

export type HttpApiConfig = z.infer<typeof httpApiConfigSchema>;

/** Was der Browser bekommt: alles außer den Musterlösungen. */
export const httpApiClientConfigSchema = z
  .object({
    betriebsart: z.literal('offline-deterministisch'),
    startbestand: z.array(auftragSchema).min(2).max(12),
    aufgaben: z.array(aufgabeBasis).min(2).max(8),
  })
  .strict();

export type HttpApiClientConfig = z.infer<typeof httpApiClientConfigSchema>;

export function toHttpApiClientConfig(value: unknown): HttpApiClientConfig {
  const cfg = httpApiConfigSchema.parse(value);
  return httpApiClientConfigSchema.parse({
    betriebsart: cfg.betriebsart,
    startbestand: cfg.startbestand,
    aufgaben: cfg.aufgaben.map((aufgabe) => ({
      id: aufgabe.id,
      titel: aufgabe.titel,
      auftrag: aufgabe.auftrag,
      tipp: aufgabe.tipp,
      fazit: aufgabe.fazit,
      start: aufgabe.start,
      ziel: aufgabe.ziel,
    })),
  });
}
