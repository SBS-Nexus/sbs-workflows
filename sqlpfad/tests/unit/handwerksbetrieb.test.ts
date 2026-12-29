import { describe, expect, it } from 'vitest';
import { LEHRPLAN } from '@/content';
import { HANDWERK } from '@/content/uebungsdaten/handwerk';
import { PERSONEN } from '@/lib/betrieb';
import { PROJEKT_LOESUNGEN } from '../sql/projekt-loesungen';

/**
 * Der Betrieb aus den Projekten ist der aus den Übungsdaten
 * (docs/LERNERLEBNIS.md, Etappe 4). Steht im Auftrag ein Name, den man in der
 * Tabelle nicht findet, glaubt man dem eigenen Ergebnis nicht mehr.
 */
describe('Der Betrieb', () => {
  const team = [
    ...HANDWERK.skript
      .slice(HANDWERK.skript.indexOf('INSERT INTO Mitarbeitende'))
      .split(';')[0]!
      .matchAll(/\(\d+, N'([^']+)',\s+N'([^']+)'/g),
  ].map(([, name, gewerk]) => ({ name, aufgabe: gewerk }));

  it('hat dieselben vier Leute wie die Tabelle Mitarbeitende', () => {
    expect(team).toHaveLength(4);
    const { chefin, ...leute } = PERSONEN;
    expect(Object.values(leute).map(({ name, aufgabe }) => ({ name, aufgabe }))).toEqual(team);
    expect(chefin.aufgabe).toBe('Leitung');
  });

  it('gibt je Modul genau einen Auftrag, in Kursreihenfolge', () => {
    expect(LEHRPLAN.projekte.map((projekt) => projekt.modul)).toEqual(
      LEHRPLAN.module.map((modul) => modul.slug),
    );
  });

  it('lässt alle zu Wort kommen', () => {
    expect(new Set(LEHRPLAN.projekte.map((projekt) => projekt.von))).toEqual(
      new Set(Object.keys(PERSONEN)),
    );
  });

  it('hat zu jedem Projekt eine geprüfte Lösung und zu keiner Lösung kein Projekt', () => {
    expect(Object.keys(PROJEKT_LOESUNGEN).sort()).toEqual(
      LEHRPLAN.projekte.map((projekt) => projekt.slug).sort(),
    );
  });

  it('nennt im Auftrag die Zahlen, die auch herauskommen', () => {
    // „Acht fertige Aufträge“ und „genau die acht abgeschlossenen“.
    expect(PROJEKT_LOESUNGEN['projekt-rechnungen-faellig']!.erwartet.zeilen).toHaveLength(8);
    // Die laufende Summe endet beim Umsatz aller abgeschlossenen Aufträge.
    const monate = PROJEKT_LOESUNGEN['projekt-monatsumsatz']!.erwartet.zeilen;
    const summe = monate.reduce((bisher, zeile) => bisher + Number(zeile[2]), 0);
    expect(monate.at(-1)![3]).toBeCloseTo(summe, 2);
  });
});
