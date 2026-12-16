import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import type { ExercisePayload, Submission } from '@/domain/content/exercise-payload';
import { gradeSubmission } from '@/domain/grading/grade';
import { httpApiConfigSchema, toHttpApiClientConfig } from '@/domain/labs/http-api-config';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';

/**
 * Stufe 6 „HTTP & APIs“: Stellung im Kurs, lösbare Aufgaben, spielbares Labor.
 */

const NEUE_KONZEPTE = [
  'http-anfrage-und-antwort',
  'url-aufbau',
  'http-methoden',
  'http-statuscodes',
  'http-header-und-body',
  'json-aufbau',
  'api-schluessel',
  'ratenbegrenzung',
  'sicher-wiederholen',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'http-und-apis');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.kind === 'HTTP_API');

function abgabe(p: ExercisePayload, richtig: boolean): Submission {
  switch (p.kind) {
    case 'singleChoice':
      return {
        kind: p.kind,
        optionId: p.options.find((o) => (o.id === p.correctOptionId) === richtig)?.id ?? '',
      };
    case 'multipleChoice':
      return {
        kind: p.kind,
        optionIds: richtig ? p.correctOptionIds : p.options.map((o) => o.id),
      };
    case 'ordering':
      return {
        kind: p.kind,
        orderedItemIds: richtig ? p.correctOrder : [...p.correctOrder].reverse(),
      };
    case 'fillIn':
      return {
        kind: p.kind,
        values: Object.fromEntries(
          p.blanks.map((b) => [b.id, richtig ? (b.accepted[0] ?? '') : 'falsch']),
        ),
      };
    case 'scenarioDecision':
      return {
        kind: p.kind,
        optionId:
          p.options.find((o) => o.quality === (richtig ? 'optimal' : 'problematic'))?.id ?? '',
      };
    case 'classification':
      return {
        kind: p.kind,
        zuordnung: Object.fromEntries(
          p.items.map((i) => [i.id, richtig ? i.correctCategoryId : (p.categories[0]?.id ?? '')]),
        ),
      };
    default:
      throw new Error(`Unerwartete Aufgabenform ${p.kind}`);
  }
}

describe('Modul „HTTP & APIs“', () => {
  it('ist veröffentlicht und steht zwischen RAG und Tool Calling', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    const position = reihenfolge.indexOf('http-und-apis');
    expect(reihenfolge.slice(position - 1, position + 2)).toEqual([
      'rag-wissen-mit-quellen',
      'http-und-apis',
      'structured-outputs-tool-calling',
    ]);
  });

  it('führt die neun neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
    expect(modul?.lessons.flatMap((l) => l.primaryConceptSlugs)).toEqual(NEUE_KONZEPTE);
    for (const [i, slug] of NEUE_KONZEPTE.entries()) {
      const voraus = konzepte.find((k) => k.slug === slug)?.prerequisiteSlugs ?? [];
      for (const v of voraus) expect(NEUE_KONZEPTE.slice(0, i)).toContain(v);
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

  it('verwendet nur reservierte Beispieladressen', () => {
    const adressen = JSON.stringify([modul, lab]).match(/https?:\/\/[a-z0-9.-]+/gi) ?? [];
    expect(adressen.length).toBeGreaterThan(0);
    for (const adresse of adressen) expect(adresse).toBe('https://api.werkstatt.example');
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

describe('HTTP-Labor', () => {
  const config = httpApiConfigSchema.parse(lab?.config);

  it('ist mit den neuen Konzepten verknüpft', () => {
    expect(lab?.slug).toBe('http-api-lab');
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Musterlösung an den Browser', () => {
    const oeffentlich = toHttpApiClientConfig(lab?.config);
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('lehnt unlösbare, schon gelöste und doppelte Aufgaben ab', () => {
    const [erste, zweite] = config.aufgaben;
    const fehler = (aufgaben: unknown[]): string[] =>
      httpApiConfigSchema.safeParse({ ...config, aufgaben }).error?.issues.map((i) => i.message) ??
      [];

    expect(fehler([{ ...erste, loesung: [erste?.start] }, zweite])).toContain(
      'Die Musterlösung löst die Aufgabe nicht.',
    );
    expect(fehler([{ ...erste, start: erste?.loesung[0] }, zweite])).toContain(
      'Die Startanfrage löst die Aufgabe bereits.',
    );
    expect(fehler([erste, erste])).toContain('Doppelte Aufgabenkennung.');
  });
});
