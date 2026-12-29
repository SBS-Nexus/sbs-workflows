import { describe, expect, it } from 'vitest';
import { anfangsSchritt } from '@/domain/lesson/resume-step';

const stand = (lastSection: string, state = 'IN_PROGRESS') => ({ state, lastSection });

describe('Wiedereinstieg in eine Lektion', () => {
  it('führt zum gemerkten Schritt', () => {
    expect(anfangsSchritt(stand('schritt-4'), 6)).toBe(4);
  });

  it('beginnt vorn, wenn es den Schritt nicht mehr gibt', () => {
    expect(anfangsSchritt(stand('schritt-9'), 6)).toBe(1);
    expect(anfangsSchritt(stand('schritt-'), 6)).toBe(1);
    expect(anfangsSchritt(stand('objective'), 6)).toBe(1);
  });

  it('versteht die Abschnitte der früheren langen Seite', () => {
    expect(anfangsSchritt(stand('modell'), 6)).toBe(1);
    expect(anfangsSchritt(stand('beispiel'), 6)).toBe(2);
    expect(anfangsSchritt(stand('aufgaben'), 6)).toBe(3);
    expect(anfangsSchritt(stand('reflexion'), 6)).toBe(6);
  });

  it('öffnet eine abgeschlossene Lektion von vorn', () => {
    expect(anfangsSchritt(stand('schritt-4', 'COMPLETED'), 6)).toBe(1);
  });
});
