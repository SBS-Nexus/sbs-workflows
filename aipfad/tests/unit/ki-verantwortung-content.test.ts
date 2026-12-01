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
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { kiVerantwortungModule } from '@/content/modules/ki-verantwortung';

/**
 * LP-12 „KI verantwortungsvoll einsetzen“: Stellung im Kurs, Rechtsstand,
 * Hinweis „keine Rechtsberatung“ und lösbare Aufgaben.
 */

const NEUE_KONZEPTE = [
  'vertrauliche-eingaben',
  'menschliche-verantwortung',
  'ki-verordnung-risikostufen',
  'ki-kompetenz',
];

const parsedCourse = courseSchema.parse(course);
const parsedConcepts = conceptDrafts.map((c) => conceptSchema.parse(c));
const parsedLabs = labDrafts.map((l) => labSchema.parse(l));
const modul = parsedCourse.modules.find((m) => m.slug === kiVerantwortungModule.slug);
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];

function musterAbgabe(p: ExercisePayload): Submission {
  switch (p.kind) {
    case 'singleChoice':
      return { kind: 'singleChoice', optionId: p.correctOptionId };
    case 'multipleChoice':
      return { kind: 'multipleChoice', optionIds: p.correctOptionIds };
    case 'ordering':
      return { kind: 'ordering', orderedItemIds: p.correctOrder };
    case 'scenarioDecision':
      return {
        kind: 'scenarioDecision',
        optionId: p.options.find((o) => o.quality === 'optimal')?.id ?? '',
      };
    case 'classification':
      return {
        kind: 'classification',
        zuordnung: Object.fromEntries(p.items.map((i) => [i.id, i.correctCategoryId])),
      };
    default:
      throw new Error(`Unerwartete Aufgabenform ${p.kind}`);
  }
}

function falscheAbgabe(p: ExercisePayload): Submission {
  switch (p.kind) {
    case 'singleChoice':
      return {
        kind: 'singleChoice',
        optionId: p.options.find((o) => o.id !== p.correctOptionId)?.id ?? '',
      };
    case 'multipleChoice':
      return { kind: 'multipleChoice', optionIds: [] };
    case 'ordering':
      return { kind: 'ordering', orderedItemIds: [...p.correctOrder].reverse() };
    case 'scenarioDecision':
      return {
        kind: 'scenarioDecision',
        optionId: p.options.find((o) => o.quality === 'problematic')?.id ?? '',
      };
    case 'classification': {
      const erste = p.categories[0]?.id ?? '';
      return {
        kind: 'classification',
        zuordnung: Object.fromEntries(p.items.map((i) => [i.id, erste])),
      };
    }
    default:
      throw new Error(`Unerwartete Aufgabenform ${p.kind}`);
  }
}

describe('Modul „KI verantwortungsvoll einsetzen“', () => {
  it('ist veröffentlicht und steht direkt hinter dem Prompting', () => {
    expect(modul?.status).toBe('PUBLISHED');
    expect(modul?.prerequisiteModuleSlugs).toEqual(['prompting-grundlagen']);
    const position = parsedCourse.modules.findIndex((m) => m.slug === 'ki-verantwortung');
    expect(parsedCourse.modules[position - 1]?.slug).toBe('prompting-grundlagen');
  });

  it('hat die vier Lektionen in dieser Reihenfolge', () => {
    expect(modul?.lessons.map((l) => l.title)).toEqual([
      'Was in den Prompt darf',
      'Ergebnisse prüfen und verantworten',
      'Die KI-Verordnung im Überblick',
      'KI-Kompetenz im Unternehmen',
    ]);
  });

  it('nennt den Rechtsstand und dass es keine Rechtsberatung ist', () => {
    expect(modul?.rationale).toContain('keine individuelle Rechtsberatung');
    expect(modul?.rationale).toContain('Stand der Rechtslage: 2. Dezember 2026');
    const ueberblick = modul?.lessons.find((l) => l.slug === 'ki-verordnung-ueberblick');
    expect(ueberblick?.mentalModel).toContain('keine individuelle Rechtsberatung');
  });

  it('gibt Art. 4 in der Fassung der Verordnung (EU) 2026/1744 wieder, nicht die alte', () => {
    const text = JSON.stringify(modul);
    expect(text).toContain('Verordnung (EU) 2026/1744');
    expect(text).toContain('Maßnahmen');
    expect(text).not.toMatch(/stellen sicher|sicherzustellen|ausreichende KI-Kompetenz/);
  });

  it('führt die vier neuen Konzepte ein, und der Kursgraph bleibt fehlerfrei', () => {
    const eingefuehrt = modul?.lessons.flatMap((l) => l.primaryConceptSlugs) ?? [];
    expect(eingefuehrt).toEqual(NEUE_KONZEPTE);
    const ergebnis = validateCourseGraph({
      course: parsedCourse,
      concepts: parsedConcepts,
      labs: parsedLabs,
    });
    expect(ergebnis.issues).toEqual([]);
  });

  it('hat je Lektion mindestens drei Aufgaben in zwei Formen und eine mit wenig Hilfe', () => {
    for (const lektion of modul?.lessons ?? []) {
      expect(lektion.exercises.length).toBeGreaterThanOrEqual(3);
      expect(new Set(lektion.exercises.map((e) => e.payload.kind)).size).toBeGreaterThanOrEqual(2);
      expect(Math.max(...lektion.exercises.map((e) => e.scaffoldLevel))).toBeGreaterThanOrEqual(4);
    }
  });

  it.each(aufgaben.map((a) => [a.slug, a] as const))(
    '%s: Musterlösung besteht, falsche Antwort nicht',
    (_slug, aufgabe) => {
      expect(
        gradeSubmission({ payload: aufgabe.payload, submission: musterAbgabe(aufgabe.payload) })
          .outcome,
      ).toBe('PASSED');
      expect(
        gradeSubmission({ payload: aufgabe.payload, submission: falscheAbgabe(aufgabe.payload) })
          .outcome,
      ).not.toBe('PASSED');
    },
  );
});
