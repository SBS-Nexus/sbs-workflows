import { describe, expect, it } from 'vitest';
import { LEHRPLAN } from '@/content';

/**
 * Gleiche Tiefe (docs/LERNERLEBNIS.md): Jede Lektion bietet mindestens vier
 * Aufgaben in drei Formen. Sie beginnt mit Lesen oder Erkennen, nicht mit
 * einem leeren Editor, und endet mit etwas Eigenem.
 */
const lektionen = LEHRPLAN.module.flatMap((modul) => modul.lektionen);

describe('Gleiche Tiefe in jeder Lektion', () => {
  it.each(lektionen.map((lektion) => [lektion.slug, lektion] as const))('%s', (_slug, lektion) => {
    const arten = lektion.aufgaben.map((aufgabe) => aufgabe.art);
    expect(arten.length).toBeGreaterThanOrEqual(4);
    expect(new Set(arten).size, 'Aufgabenformen').toBeGreaterThanOrEqual(3);
    expect(arten[0], 'erste Aufgabe').not.toBe('ABFRAGE_SCHREIBEN');

    // Am Ende steht eine eigene Abfrage oder das Schwerste der Lektion.
    const letzte = lektion.aufgaben.at(-1)!;
    expect(['EINFACHAUSWAHL', 'MEHRFACHAUSWAHL'], 'letzte Aufgabe').not.toContain(letzte.art);
    if (letzte.art !== 'ABFRAGE_SCHREIBEN') {
      expect(letzte.schwierigkeit).toBe(
        Math.max(...lektion.aufgaben.map((aufgabe) => aufgabe.schwierigkeit)),
      );
    }
  });
});
