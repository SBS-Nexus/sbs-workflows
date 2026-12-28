import { describe, expect, it } from 'vitest';
import {
  lernSchritte,
  lernZustand,
  leseSchritt,
  modulStand,
  schrittAnsage,
  schrittStand,
} from '@/lib/learning-stage';

/**
 * KANONISCH ist `docs/learning-stage/learning-stage.test.ts`; jede App prüft
 * mit ihrer Kopie die eigene Kopie des Vertrags.
 */

const aufgaben = [{ bestanden: true }, { bestanden: false }];

describe('Schritte einer Lektion', () => {
  it('stehen überall in derselben Reihenfolge', () => {
    expect(lernSchritte(aufgaben).map((s) => s.name)).toEqual([
      'Idee',
      'Beispiel',
      'Aufgabe 1',
      'Aufgabe 2',
      'Rückblick',
    ]);
  });

  it('lassen das Beispiel weg, wenn es keines gibt', () => {
    expect(lernSchritte(aufgaben, { beispiel: false }).map((s) => s.art)).toEqual([
      'idee',
      'aufgabe',
      'aufgabe',
      'rueckblick',
    ]);
  });

  it('kommen auch ohne Aufgaben aus', () => {
    expect(lernSchritte([]).map((s) => s.name)).toEqual(['Idee', 'Beispiel', 'Rückblick']);
  });

  it('zeigen eine bestandene Aufgabe als geschafft, auch wenn sie noch vor einem liegt', () => {
    const schritte = lernSchritte(aufgaben);
    expect(schrittStand(schritte[0]!, 1, 1)).toBe('hier');
    expect(schrittStand(schritte[1]!, 2, 1)).toBe('kommt');
    expect(schrittStand(schritte[2]!, 3, 1)).toBe('vorbei');
  });

  it('sagen den Zustand einer Aufgabe in Worten', () => {
    const schritte = lernSchritte(aufgaben);
    expect(schrittAnsage(schritte[0]!, 1, 5)).toBe('Idee');
    expect(schrittAnsage(schritte[2]!, 3, 1)).toBe('Aufgabe 1, bestanden');
    expect(schrittAnsage(schritte[3]!, 4, 5)).toBe('Aufgabe 2, noch offen');
    expect(schrittAnsage(schritte[3]!, 4, 1)).toBe('Aufgabe 2');
  });
});

describe('Schritt aus der Adresse', () => {
  it.each([
    ['1', 1],
    ['5', 5],
  ])('liest %s', (wert, erwartet) => {
    expect(leseSchritt(wert, 5)).toBe(erwartet);
  });

  it.each([null, undefined, '', '0', '6', '-1', '2.5', '1e1', 'zwei', ' 2', '0000002'])(
    'verwirft %s',
    (wert) => {
      expect(leseSchritt(wert, 5)).toBeNull();
    },
  );
});

describe('Stand', () => {
  it('übersetzt den gespeicherten Stand', () => {
    expect(lernZustand('COMPLETED')).toBe('fertig');
    expect(lernZustand('IN_PROGRESS')).toBe('begonnen');
    expect(lernZustand('NOT_STARTED')).toBe('offen');
    expect(lernZustand(undefined)).toBe('offen');
  });

  it('fasst die Lektionen eines Moduls zusammen', () => {
    expect(modulStand([])).toEqual({ fertig: 0, gesamt: 0, zustand: 'offen' });
    expect(modulStand([{ zustand: 'offen' }, { zustand: 'begonnen' }])).toEqual({
      fertig: 0,
      gesamt: 2,
      zustand: 'begonnen',
    });
    expect(modulStand([{ zustand: 'fertig' }, { zustand: 'offen' }]).zustand).toBe('begonnen');
    expect(modulStand([{ zustand: 'fertig' }, { zustand: 'fertig' }]).zustand).toBe('fertig');
  });
});
