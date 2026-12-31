import { describe, expect, it } from 'vitest';
import { rawCourse } from '@/content';

/**
 * Gleiche Tiefe (docs/LERNERLEBNIS.md): Jede Lektion bietet mindestens vier
 * Aufgaben in drei Formen und endet mit der, die am wenigsten Hilfe gibt.
 */
const lektionen = rawCourse.modules.flatMap((modul) => modul.lessons);

describe('Gleiche Tiefe in jeder Lektion', () => {
  it.each(lektionen.map((lektion) => [lektion.slug, lektion] as const))('%s', (_slug, lektion) => {
    expect(lektion.exercises.length).toBeGreaterThanOrEqual(4);
    expect(
      new Set(lektion.exercises.map((aufgabe) => aufgabe.payload.kind)).size,
      'Aufgabenformen',
    ).toBeGreaterThanOrEqual(3);
    const stufen = lektion.exercises.map((aufgabe) => aufgabe.scaffoldLevel ?? 0);
    expect(stufen.at(-1), 'letzte Aufgabe').toBe(Math.max(...stufen));
  });
});
