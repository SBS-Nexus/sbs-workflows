import { describe, expect, it } from 'vitest';
import {
  alleEinstellungen,
  fuehreAus,
  waehleVerlauf,
  zaehleAnfragen,
  type Testfall,
  type Verlauf,
} from '@/domain/tool-calling/schleife';

/** Die Auswahl der Abläufe im Werkzeug-Labor. */

const verlauf = (teil: Partial<Verlauf>): Verlauf => ({
  wenn: {},
  bestanden: true,
  hinweis: '',
  schritte: [{ art: 'antwort', text: 'Fertig.' }],
  ...teil,
});

const FALL: Testfall = {
  id: 'fall',
  titel: 'Fall',
  frage: 'Frage?',
  erwartet: 'Antwort.',
  verlaeufe: [
    verlauf({ wenn: { a: ['1'], b: ['x'] }, bestanden: false, hinweis: 'beides' }),
    verlauf({ wenn: { a: ['1', '2'] }, hinweis: 'nur a' }),
  ],
};

describe('Auswahl des Verlaufs', () => {
  it('nimmt den ersten Verlauf, dessen Bedingungen alle zutreffen', () => {
    expect(waehleVerlauf(FALL, { a: '1', b: 'x' })?.hinweis).toBe('beides');
    expect(waehleVerlauf(FALL, { a: '1', b: 'y' })?.hinweis).toBe('nur a');
    expect(waehleVerlauf(FALL, { a: '2', b: 'x' })?.hinweis).toBe('nur a');
  });

  it('findet ohne passende Bedingung nichts und führt dann auch nichts aus', () => {
    expect(waehleVerlauf(FALL, { a: '3', b: 'x' })).toBeUndefined();
    expect(fuehreAus([FALL], { a: '3', b: 'x' })).toBeNull();
    expect(fuehreAus([FALL], {})).toBeNull();
  });

  it('gilt erst als gelöst, wenn jeder Testfall besteht', () => {
    const immer: Testfall = { ...FALL, id: 'immer', verlaeufe: [verlauf({})] };
    expect(fuehreAus([immer, FALL], { a: '1', b: 'x' })?.geloest).toBe(false);
    expect(fuehreAus([immer, FALL], { a: '1', b: 'y' })?.geloest).toBe(true);
  });
});

describe('Anzahl der Anfragen', () => {
  const aufruf = { art: 'aufruf', aufrufe: [{ id: 'aufruf_1', werkzeug: 'w', argumente: {} }] };
  const ergebnis = { art: 'ergebnis', ergebnisse: [{ zu: 'aufruf_1', text: 'da' }] };

  it('zählt jede Antwort des Modells und jede Ablehnung, nicht die Arbeit des Programms', () => {
    expect(zaehleAnfragen(verlauf({}))).toBe(1);
    expect(
      zaehleAnfragen(
        verlauf({
          schritte: [
            aufruf,
            { art: 'rueckfrage', text: 'Absagen?', antwort: 'Ja' },
            ergebnis,
            { art: 'antwort', text: 'Erledigt.' },
          ] as Verlauf['schritte'],
        }),
      ),
    ).toBe(2);
    expect(
      zaehleAnfragen(
        verlauf({
          schritte: [aufruf, ergebnis, { art: 'abgelehnt', text: '400' }] as Verlauf['schritte'],
        }),
      ),
    ).toBe(2);
  });

  it('übernimmt die Angabe, wenn ein Verlauf Runden zusammenfasst', () => {
    expect(zaehleAnfragen(verlauf({ anfragen: 84 }))).toBe(84);
  });
});

describe('Alle Einstellungen', () => {
  it('bildet jede Kombination genau einmal', () => {
    const kombinationen = alleEinstellungen([
      {
        id: 'a',
        name: 'A',
        optionen: [
          { id: '1', text: '' },
          { id: '2', text: '' },
        ],
      },
      {
        id: 'b',
        name: 'B',
        optionen: [
          { id: 'x', text: '' },
          { id: 'y', text: '' },
          { id: 'z', text: '' },
        ],
      },
    ]);
    expect(kombinationen).toHaveLength(6);
    expect(new Set(kombinationen.map((k) => JSON.stringify(k))).size).toBe(6);
  });
});
