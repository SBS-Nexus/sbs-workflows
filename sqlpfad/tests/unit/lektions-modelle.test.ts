import { describe, expect, it } from 'vitest';
import { LEHRPLAN, UEBUNGSDATEN } from '@/content';
import {
  ABFRAGE_SCHRITTE,
  ABFRAGE_ZEILEN,
  BETRAEGE,
  JOIN_AUFTRAEGE,
  JOIN_KUNDEN,
  KALENDERTAGE,
  MENGEN_OPERATIONEN,
  MODELL_VON_LEKTION,
  STADT_BEDINGUNGEN,
  STAEDTE,
  TEAM,
  TRANSAKTION_START,
  ZUTEILUNG_NACHHER,
  ZUTEILUNG_VORHER,
  antwort,
  antwortUrteil,
  datumUrteil,
  datumsabstand,
  fensterSumme,
  fensterUrteil,
  fuehreAus,
  joinUrteil,
  kombiniere,
  mengenUrteil,
  modellVonLektion,
  registerUrteil,
  suchaufwand,
  verbinde,
  zwischenstand,
  type Anweisung,
} from '@/domain/lektion/modelle';

/**
 * Regeln und Sätze der kleinen Modelle. Den Vergleich mit einem echten
 * SQL Server macht `tests/sql/modelle.integration.test.ts`.
 */
describe('Zuordnung der kleinen Modelle', () => {
  it('gibt jedem Modul genau ein Modell', () => {
    const slugs = Object.keys(MODELL_VON_LEKTION);
    for (const modul of LEHRPLAN.module) {
      const mitModell = modul.lektionen.filter((lektion) => slugs.includes(lektion.slug));
      expect(
        mitModell.map((lektion) => lektion.slug),
        modul.slug,
      ).toHaveLength(1);
    }
    expect(slugs).toHaveLength(LEHRPLAN.module.length);
    expect(new Set(Object.values(MODELL_VON_LEKTION)).size).toBe(slugs.length);
  });

  it('liefert ohne Modell nichts, auch nicht für geerbte Namen', () => {
    expect(modellVonLektion('lektion-indizes')).toBe('register');
    expect(modellVonLektion('gibt-es-nicht')).toBeNull();
    expect(modellVonLektion('toString')).toBeNull();
  });
});

describe('Die Modelle zeigen die Zeilen des Übungsdatensatzes', () => {
  const skript = UEBUNGSDATEN.find((datensatz) => datensatz.slug === 'handwerk')!.skript;

  it('kennt jede Person, jeden Auftrag und jeden Stundensatz', () => {
    for (const { name, stadt } of STAEDTE) {
      expect(skript).toMatch(
        new RegExp(`N'${name}',\\s+${stadt === null ? 'NULL' : `N'${stadt}'`},`),
      );
    }
    for (const { name, satz } of TEAM) {
      expect(skript).toMatch(new RegExp(`N'${name}',\\s+N'[^']+',\\s+${satz.toFixed(2)}\\)`));
    }
    for (const { id, name } of JOIN_KUNDEN) expect(skript).toContain(`(${id}, N'${name}'`);
    for (const { id, kundeId, bezeichnung } of JOIN_AUFTRAEGE) {
      expect(skript).toMatch(
        new RegExp(`\\(${id},\\s+${kundeId}, (\\d+|NULL),\\s+N'${bezeichnung}'`),
      );
    }
  });
});

describe('Drei Antworten', () => {
  it('kennt zu NULL nur mit IS NULL eine klare Antwort', () => {
    expect(STADT_BEDINGUNGEN.map((bedingung) => antwort(bedingung, null))).toEqual([
      'unbekannt',
      'unbekannt',
      'wahr',
    ]);
    expect(STADT_BEDINGUNGEN.map((bedingung) => antwort(bedingung, 'Mannheim'))).toEqual([
      'wahr',
      'unbekannt',
      'falsch',
    ]);
  });

  it('nennt im Urteil so viele Zeilen, wie bleiben', () => {
    for (const bedingung of STADT_BEDINGUNGEN) {
      const bleiben = STAEDTE.filter(({ stadt }) => antwort(bedingung, stadt) === 'wahr').length;
      expect(antwortUrteil(bedingung)).toContain(bleiben === 0 ? 'Keine Zeile' : 'Eine Zeile');
    }
  });
});

describe('Reihenfolge der Verarbeitung', () => {
  it('schreibt SELECT zuerst und verarbeitet es als Drittes', () => {
    expect(ABFRAGE_ZEILEN[0]).toMatchObject({ schritt: 3 });
    for (const { code, schritt } of ABFRAGE_ZEILEN) {
      expect(code.startsWith(ABFRAGE_SCHRITTE[schritt - 1]!)).toBe(true);
    }
  });

  it('verändert die Tabelle Schritt für Schritt', () => {
    expect(zwischenstand(1).zeilen).toHaveLength(4);
    expect(zwischenstand(2)).toMatchObject({ spalten: ['Name', 'Stundensatz'] });
    expect(zwischenstand(3).zeilen.map(([, zahl]) => zahl)).toEqual([544, 544, 568]);
    expect(zwischenstand(4).zeilen.map(([name]) => name)).toEqual([
      'Paul Denk',
      'Katrin Storz',
      'Miriam Hoff',
    ]);
  });
});

describe('JOIN', () => {
  it('lässt ohne Partner weg, behält oder sucht genau danach', () => {
    expect(verbinde('INNER JOIN')).toHaveLength(3);
    expect(verbinde('LEFT JOIN')).toHaveLength(4);
    expect(verbinde('LEFT JOIN + IS NULL')).toEqual([{ name: 'Elif Yilmaz', auftrag: null }]);
    expect(joinUrteil('LEFT JOIN')).toContain('4 Zeilen');
  });
});

describe('Transaktion', () => {
  const lauf = (...anweisungen: Anweisung[]) => anweisungen.reduce(fuehreAus, TRANSAKTION_START);

  it('zeigt eine Änderung bis zum COMMIT nur dir', () => {
    const mitten = lauf('BEGIN', 'UPDATE');
    expect(mitten).toMatchObject({
      eigene: ZUTEILUNG_NACHHER,
      gespeichert: ZUTEILUNG_VORHER,
      offen: true,
    });
    expect(fuehreAus(mitten, 'COMMIT')).toMatchObject({
      gespeichert: ZUTEILUNG_NACHHER,
      offen: false,
    });
    expect(fuehreAus(mitten, 'ROLLBACK')).toMatchObject({
      eigene: ZUTEILUNG_VORHER,
      gespeichert: ZUTEILUNG_VORHER,
      offen: false,
    });
  });

  it('speichert ohne BEGIN sofort und holt nichts zurück', () => {
    const danach = lauf('UPDATE', 'ROLLBACK');
    expect(danach.gespeichert).toBe(ZUTEILUNG_NACHHER);
    expect(danach.meldung).toContain('3903');
    expect(lauf('COMMIT').meldung).toContain('3902');
  });

  it('bleibt bei einer Klammer und ändert ohne UPDATE nichts', () => {
    expect(lauf('BEGIN', 'BEGIN')).toMatchObject({ offen: true });
    expect(lauf('BEGIN', 'BEGIN').meldung).toContain('schon offen');
    expect(lauf('BEGIN', 'COMMIT').meldung).toContain('Geändert war nichts');
    expect(lauf('BEGIN', 'ROLLBACK').gespeichert).toBe(ZUTEILUNG_VORHER);
  });
});

describe('Kalender', () => {
  it('zählt Grenzen, keine vollen Einheiten', () => {
    expect(KALENDERTAGE).toHaveLength(15);
    expect([KALENDERTAGE[0], KALENDERTAGE[7]]).toEqual(['2025-12-25', '2026-01-01']);
    expect(datumsabstand('2025-12-31', '2026-01-01')).toEqual({ tage: 1, monate: 1, jahre: 1 });
    expect(datumsabstand('2026-01-08', '2025-12-25')).toEqual({ tage: -14, monate: -1, jahre: -1 });
  });

  it('beschreibt gleich, vorwärts, rückwärts und über Neujahr', () => {
    expect(datumUrteil('2025-12-31', '2025-12-31')).toContain('überall 0');
    expect(datumUrteil('2025-12-25', '2025-12-31')).toBe(
      '6 Tage, aber 0 Monate. Der Monatswechsel liegt nicht dazwischen.',
    );
    expect(datumUrteil('2025-12-31', '2026-01-01')).toContain('1 Tag, und trotzdem 1 Monat');
    expect(datumUrteil('2026-01-02', '2026-01-01')).toContain('−1 Tag.');
  });
});

describe('Mengen', () => {
  it('entfernt Doppelungen überall außer bei UNION ALL', () => {
    expect(MENGEN_OPERATIONEN.map((operation) => kombiniere(operation, 3).length)).toEqual([
      4, 8, 1, 2,
    ]);
    for (const operation of ['UNION', 'EXCEPT', 'INTERSECT'] as const) {
      expect(kombiniere(operation, 3)).toEqual(kombiniere(operation, 1));
    }
    expect(mengenUrteil('EXCEPT', 2)).toContain('1 Zeile.');
    expect(mengenUrteil('UNION ALL', 2)).toContain('7 Zeilen.');
  });
});

describe('Fenster', () => {
  it('wächst mit ORDER BY und sieht ohne alles', () => {
    const nummern = BETRAEGE.map((_, i) => i + 1);
    expect(nummern.map((n) => fensterSumme('OVER (ORDER BY PositionId)', n))).toEqual([
      200, 250, 350, 400, 500,
    ]);
    expect(new Set(nummern.map((n) => fensterSumme('OVER ()', n)))).toEqual(new Set([500]));
    expect(fensterUrteil('OVER (ORDER BY PositionId)', 3)).toContain('200 + 50 + 100 = 350');
    expect(fensterUrteil('OVER ()', 2)).toContain('50 von 500, also 10 Prozent');
  });
});

describe('Register', () => {
  it('spart beim Lesen und kostet beim Schreiben', () => {
    expect(suchaufwand(6, 0)).toEqual({ zeilen: 1_000_000, lesen: 1_000_000, schreiben: 1 });
    expect(suchaufwand(6, 1)).toEqual({ zeilen: 1_000_000, lesen: 20, schreiben: 2 });
    expect(suchaufwand(6, 5)).toMatchObject({ lesen: 20, schreiben: 6 });
    expect(suchaufwand(1, 1).lesen).toBeLessThan(10);
  });

  it('beschreibt klein, groß, einen und viele Indizes', () => {
    expect(registerUrteil(1, 0)).toContain('merkt das niemand');
    expect(registerUrteil(6, 0)).toContain('1.000.000 Zeilen');
    expect(registerUrteil(6, 1)).toContain('20 Schritten');
    expect(registerUrteil(6, 4)).toContain('an 5 Stellen');
  });
});
