import { describe, expect, it } from 'vitest';
import { anfangsSchritt } from '@/domain/aufgabe/einstieg';

describe('Einstieg in eine Lektion', () => {
  it('beginnt neu bei der Idee', () => {
    expect(anfangsSchritt([false, false, false], false)).toBe(1);
    expect(anfangsSchritt([], false)).toBe(1);
  });

  it('geht zur ersten offenen Aufgabe, auch wenn spätere schon gelöst sind', () => {
    expect(anfangsSchritt([true, false, false], false)).toBe(3);
    expect(anfangsSchritt([false, true, false], false)).toBe(2);
  });

  it('geht zum Rückblick, wenn alles gelöst ist', () => {
    expect(anfangsSchritt([true, true], false)).toBe(4);
  });

  it('schlägt eine abgeschlossene Lektion vorne auf', () => {
    expect(anfangsSchritt([true, true], true)).toBe(1);
  });
});
