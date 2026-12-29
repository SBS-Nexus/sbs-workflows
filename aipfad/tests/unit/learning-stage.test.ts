import { describe, expect, it } from 'vitest';
import {
  auftragsSchritte,
  lernSchritte,
  lernZustand,
  leseSchritt,
  modulStand,
  schrittAnsage,
  schrittStand,
} from '@/lib/learning-stage';
import { betriebAnderswo, PERSONEN } from '@/lib/betrieb';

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

describe('Schritte eines Auftrags', () => {
  it('gehen vom Zettel über die Ziele zum Ergebnis', () => {
    const schritte = auftragsSchritte(aufgaben);
    expect(schritte.map((s) => s.name)).toEqual(['Zettel', 'Ziel 1', 'Ziel 2', 'Ergebnis']);
    expect(schrittAnsage(schritte[1]!, 2, 1)).toBe('Ziel 1, bestanden');
    expect(schrittAnsage(schritte[2]!, 3, 4)).toBe('Ziel 2, noch offen');
  });
});

describe('Der Betrieb', () => {
  it('nennt jede Person mit Aufgabe und eigenem Kürzel', () => {
    const personen = Object.values(PERSONEN);
    expect(personen).toHaveLength(5);
    expect(new Set(personen.map((p) => p.kuerzel)).size).toBe(personen.length);
    for (const person of personen) {
      expect(person.kuerzel).toMatch(/^[A-Z]{2}$/);
      expect(person.aufgabe).not.toBe('');
    }
  });

  it('führt nur in Pfade, deren Adresse bekannt ist', () => {
    expect(betriebAnderswo([])).toEqual([]);
    expect(betriebAnderswo([{ app: 'ai', name: 'AIPfad', href: 'https://ai.example' }])).toEqual([
      {
        name: 'AIPfad',
        href: 'https://ai.example/auftraege',
        text: expect.any(String),
      },
    ]);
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
