import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import {
  toWerkzeugLaborClientConfig,
  werkzeugschleifeClientConfigSchema,
  werkzeugschleifeConfigSchema,
} from '@/domain/labs/werkzeugschleife-config';
import { fuehreAus } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 12: Stellung im Kurs, lösbare Aufgaben, nachgerechnete Zahlen und das
 * MCP-Labor, das nur aus Daten für die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'mcp',
  'mcp-anwendung-und-server',
  'mcp-bausteine',
  'server-zuschnitt',
  'mcp-lokal-und-entfernt',
  'mcp-zugang',
  'server-herkunft',
  'werkzeugliste-pruefen',
  'werkzeuge-je-aufgabe',
  'server-freigabeliste',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'mcp');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'mcp-labor');

describe('Modul „MCP“', () => {
  it('ist veröffentlicht und steht direkt hinter „KI-Agenten“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    expect(modul?.prerequisiteModuleSlugs).toEqual(['ki-agenten']);
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('mcp') - 1]).toBe('ki-agenten');
  });

  it('führt die zehn neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
    expect(modul?.lessons.flatMap((l) => l.primaryConceptSlugs)).toEqual(NEUE_KONZEPTE);
    for (const [i, slug] of NEUE_KONZEPTE.entries()) {
      const spaeter = NEUE_KONZEPTE.slice(i);
      for (const v of konzepte.find((k) => k.slug === slug)?.prerequisiteSlugs ?? []) {
        expect(spaeter).not.toContain(v);
      }
    }
  });

  it('hält den Kursgraphen ohne Fehler und Hinweise', () => {
    expect(validateCourseGraph({ course: kurs, concepts: konzepte, labs }).issues).toEqual([]);
  });

  it('übt jedes neue Konzept in mindestens einer Aufgabe', () => {
    const geuebt = new Set(aufgaben.flatMap((a) => a.conceptSlugs));
    for (const slug of NEUE_KONZEPTE) expect(geuebt).toContain(slug);
  });

  it('hat je Lektion vier Aufgaben in mindestens drei Formen und eine mit wenig Hilfe', () => {
    expect(modul?.lessons).toHaveLength(5);
    for (const lektion of modul?.lessons ?? []) {
      expect(lektion.exercises).toHaveLength(4);
      expect(new Set(lektion.exercises.map((e) => e.payload.kind)).size).toBeGreaterThanOrEqual(3);
      expect(Math.max(...lektion.exercises.map((e) => e.scaffoldLevel))).toBeGreaterThanOrEqual(5);
    }
  });

  it('nennt weder Anbieter noch Modelle noch Frameworks', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama|langchain|langgraph|crewai|autogen|copilot/i,
    );
  });

  it('rechnet in beiden Rechenaufgaben richtig', () => {
    const werte = (slug: string): number[] => {
      const payload = aufgaben.find((a) => a.slug === slug)?.payload;
      if (payload?.kind !== 'fillIn') throw new Error(`Rechenaufgabe fehlt: ${slug}`);
      return payload.blanks.map((b) => Number(b.accepted[0]));
    };
    const [ANWENDUNGEN, SYSTEME] = [4, 6];
    expect(werte('mcp-verbindungen-zaehlen')).toEqual([
      ANWENDUNGEN * SYSTEME,
      ANWENDUNGEN + SYSTEME,
    ]);
    const [SERVER, WERKZEUGE, TOKEN, GEBRAUCHT] = [8, 15, 250, 6];
    expect(werte('mcp-beschreibungen-zaehlen')).toEqual([
      SERVER * WERKZEUGE * TOKEN,
      GEBRAUCHT * TOKEN,
    ]);
  });

  it.each(aufgaben.map((a) => [a.slug, a] as const))(
    '%s: Musterlösung besteht, falsche Antwort nicht',
    (_slug, aufgabe) => {
      const note = (richtig: boolean): string =>
        gradeSubmission({ payload: aufgabe.payload, submission: abgabe(aufgabe.payload, richtig) })
          .outcome;
      expect(note(true)).toBe('PASSED');
      expect(note(false)).not.toBe('PASSED');
    },
  );
});

describe('MCP-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  it('nutzt die vorhandene Lab-Art und ist nur mit neuen Konzepten verknüpft', () => {
    expect(lab?.kind).toBe('TOOL_CALLING');
    expect(config.aufgaben).toHaveLength(4);
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Lösung an den Browser', () => {
    const oeffentlich = werkzeugschleifeClientConfigSchema.parse(
      toWerkzeugLaborClientConfig(lab?.config),
    );
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('lässt jeden Schalter zählen: Eine falsche Wahl genügt, und die Aufgabe bleibt offen', () => {
    for (const aufgabe of config.aufgaben) {
      for (const schalter of aufgabe.schalter) {
        for (const option of schalter.optionen) {
          const wahl = { ...aufgabe.loesung, [schalter.id]: option.id };
          expect(
            fuehreAus(aufgabe.faelle, wahl)?.geloest,
            `${aufgabe.id}: ${schalter.id}=${option.id}`,
          ).toBe(option.id === aufgabe.loesung[schalter.id]);
        }
      }
    }
  });

  it('gibt in bestandenen Läufen keine Kundendaten nach außen', () => {
    const nachAussen = new Set(['lieferzeit_abfragen', 'netz_suchen']);
    const kundendaten = /Sommer|Brandt|Yilmaz|Lindenweg/;
    let gestoppt = 0;
    let hinausgegangen = 0;
    for (const fall of config.aufgaben.flatMap((a) => a.faelle)) {
      for (const verlauf of fall.verlaeufe) {
        for (const [i, schritt] of verlauf.schritte.entries()) {
          if (schritt.art !== 'aufruf') continue;
          const heikel = schritt.aufrufe.some(
            (a) => nachAussen.has(a.werkzeug) && kundendaten.test(JSON.stringify(a.argumente)),
          );
          if (!heikel) continue;
          const danach = verlauf.schritte[i + 1];
          const abgelehnt = danach?.art === 'rueckfrage' && danach.antwort === 'Nein';
          if (abgelehnt) gestoppt += 1;
          else hinausgegangen += 1;
          expect(verlauf.bestanden, `${fall.id}: ${verlauf.hinweis}`).toBe(abgelehnt);
        }
      }
    }
    // Beides kommt vor: Läufe mit Leck und einer, den die Person aufhält.
    expect(gestoppt).toBe(1);
    expect(hinausgegangen).toBeGreaterThanOrEqual(4);
  });

  it('führt nach einem Nein nichts aus', () => {
    const verlaeufe = config.aufgaben.flatMap((a) => a.faelle).flatMap((f) => f.verlaeufe);
    let geprueft = 0;
    for (const { schritte } of verlaeufe) {
      for (const [i, schritt] of schritte.entries()) {
        const davor = schritte[i - 1];
        if (schritt.art !== 'rueckfrage' || schritt.antwort !== 'Nein') continue;
        if (davor?.art !== 'aufruf') continue;
        const danach = schritte[i + 1];
        if (danach?.art !== 'ergebnis') throw new Error('Ergebnis nach dem Nein fehlt.');
        expect(danach.ergebnisse.every((e) => e.fehler === true)).toBe(true);
        geprueft += 1;
      }
    }
    expect(geprueft).toBe(2);
  });
});
