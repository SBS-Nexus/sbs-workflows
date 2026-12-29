import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import { alsEuro, kostenJeTausend } from '@/domain/ki-api/simulator';
import { kiApiConfigSchema, toKiApiClientConfig } from '@/domain/labs/ki-api-config';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 7 „KI-APIs & SDKs“: Stellung im Kurs, lösbare Aufgaben, spielbares
 * Labor und keine Aussage, die an einem echten Modell oder Preis hängt.
 */

const NEUE_KONZEPTE = [
  'ki-api-anfrage',
  'gespraechsverlauf-mitschicken',
  'stoppgrund',
  'token-abrechnung',
  'prompt-zwischenspeicher',
  'streaming-antworten',
  'sdk',
  'modellversion-festlegen',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ki-apis-und-sdks');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.kind === 'AI_API');

describe('Modul „KI-APIs & SDKs“', () => {
  it('ist veröffentlicht und steht zwischen HTTP und Tool Calling', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    const position = reihenfolge.indexOf('ki-apis-und-sdks');
    expect(reihenfolge.slice(position - 1, position + 2)).toEqual([
      'http-und-apis',
      'ki-apis-und-sdks',
      'structured-outputs-tool-calling',
    ]);
  });

  it('führt die acht neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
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
    for (const lektion of modul?.lessons ?? []) {
      expect(lektion.exercises).toHaveLength(4);
      expect(new Set(lektion.exercises.map((e) => e.payload.kind)).size).toBeGreaterThanOrEqual(3);
      expect(Math.max(...lektion.exercises.map((e) => e.scaffoldLevel))).toBeGreaterThanOrEqual(5);
    }
  });

  it('nennt keinen echten Anbieter, kein echtes Modell und nur reservierte Adressen', () => {
    const text = JSON.stringify([modul, lab]);
    expect(text).not.toMatch(/openai|anthropic|claude|gpt-|gemini|mistral|llama/i);
    const adressen = text.match(/https?:\/\/[a-z0-9.-]+/gi) ?? [];
    expect(adressen.length).toBeGreaterThan(0);
    for (const adresse of adressen) expect(adresse).toBe('https://api.sprachmodell.example');
  });

  it('rechnet im Kostenbeispiel dasselbe vor wie der Simulator', () => {
    const preise = { id: 'beispiel', name: 'Beispiel', preisEingabe: 2, preisAusgabe: 10 };
    const beispiel = modul?.lessons.find((l) => l.slug === 'token-kosten-grenzen')?.workedExample;
    expect(beispiel?.outcome).toContain(alsEuro(kostenJeTausend(preise, 24_100, 300)));
    expect(beispiel?.outcome).toContain(alsEuro(kostenJeTausend(preise, 700, 300)));
    expect(kostenJeTausend(preise, 3000, 500)).toBe(6 + 5);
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

describe('KI-API-Labor', () => {
  const config = kiApiConfigSchema.parse(lab?.config);

  it('ist mit den neuen Konzepten verknüpft', () => {
    expect(lab?.slug).toBe('ki-api-lab');
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Musterlösung an den Browser', () => {
    const oeffentlich = toKiApiClientConfig(lab?.config);
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('lehnt unlösbare, schon gelöste, doppelte und zu leichte Aufgaben ab', () => {
    const [erste, , dritte] = config.aufgaben;
    if (!erste || !dritte) throw new Error('Das Labor braucht mindestens drei Aufgaben.');
    const fehler = (aufgaben: unknown[]): string[] =>
      kiApiConfigSchema.safeParse({ ...config, aufgaben }).error?.issues.map((i) => i.message) ??
      [];

    expect(fehler([{ ...erste, loesung: erste.start }, dritte])).toContain(
      'Die Musterlösung löst die Aufgabe nicht.',
    );
    expect(fehler([{ ...erste, start: erste.loesung }, dritte])).toContain(
      'Die Startanfrage löst die Aufgabe bereits.',
    );
    expect(fehler([erste, erste])).toContain('Doppelte Aufgabenkennung.');
    expect(fehler([erste, { ...dritte, budget: 500 }])).toContain(
      'Der Kostenrahmen ist auch ohne Weglassen eingehalten.',
    );
    expect(
      fehler([erste, { ...dritte, start: { ...dritte.start, mitgeschickt: ['regeln'] } }]),
    ).toContain('Unbekannter oder fester Baustein.');
  });
});
