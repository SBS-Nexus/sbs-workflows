import { describe, expect, it } from 'vitest';
import { course } from '@/content/course';
import { courseSchema } from '@/domain/content/schema';
import { gradeSubmission, toPublicPayload } from '@/domain/grading/grade';
import { musterloesung } from '../musterloesung';

/**
 * Gleiche Tiefe (docs/LERNERLEBNIS.md, Etappe 2): Jede Lektion bietet
 * mindestens vier Aufgaben, vom Kennenlernen bis zum Anwenden ohne Hilfe.
 * Und jede Aufgabe des Kurses ist mit ihrer hinterlegten Lösung bestehbar.
 */
const lektionen = courseSchema.parse(course).modules.flatMap((m) => m.lessons);
const aufgaben = lektionen.flatMap((l) => l.exercises);

describe('Gleiche Tiefe in jeder Lektion', () => {
  it.each(lektionen.map((l) => [l.slug, l] as const))(
    '%s: vier Aufgaben, abwechslungsreich, am Ende mit wenig Hilfe',
    (_slug, lektion) => {
      expect(lektion.exercises.length).toBeGreaterThanOrEqual(4);
      expect(
        new Set(lektion.exercises.map((e) => e.payload.kind)).size,
        'Aufgabenformen',
      ).toBeGreaterThanOrEqual(3);
      const stufen = lektion.exercises.map((e) => e.scaffoldLevel);
      expect(stufen.at(-1), 'letzte Aufgabe').toBe(Math.max(...stufen));
      expect(Math.max(...stufen)).toBeGreaterThanOrEqual(5);
      for (const aufgabe of lektion.exercises) {
        expect(aufgabe.hints.length, aufgabe.slug).toBeGreaterThanOrEqual(1);
      }
    },
  );

  it('vergibt jeden Aufgabennamen nur einmal je Lektion und jede Kennung nur einmal', () => {
    expect(new Set(aufgaben.map((a) => a.slug)).size).toBe(aufgaben.length);
    for (const lektion of lektionen) {
      const titel = lektion.exercises.map((e) => e.title);
      expect(new Set(titel).size, lektion.slug).toBe(titel.length);
    }
  });
});

describe('Jede Aufgabe ist lösbar', () => {
  it.each(aufgaben.map((a) => [a.slug, a] as const))('%s', (_slug, aufgabe) => {
    const ergebnis = gradeSubmission({
      payload: aufgabe.payload,
      submission: musterloesung(aufgabe.payload),
    });
    expect(ergebnis.outcome).toBe('PASSED');
    if (aufgabe.payload.kind === 'ordering') {
      const { items } = toPublicPayload(aufgabe.payload) as { items: { id: string }[] };
      expect(items.map((i) => i.id)).not.toEqual(aufgabe.payload.correctOrder);
    }
  });
});
