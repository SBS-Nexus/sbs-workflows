import { describe, expect, it } from 'vitest';
import { rawCourse } from '@/content';
import {
  DREHTUER_GRENZE,
  EINGABEN,
  GAESTE,
  GAESTE_START,
  MODELL_VON_LEKTION,
  UMSAETZE,
  alsFloat,
  alsListe,
  ausschnitt,
  ausschnittUrteil,
  automatUrteil,
  bruttoText,
  drehtuer,
  drehtuerUrteil,
  gaesteUrteil,
  gastUmtragen,
  modellVonLektion,
  netzUrteil,
  rechnung,
  rechnungUrteil,
  tarif,
  tischUrteil,
  tischplan,
  treppenUrteil,
  verknuepfe,
  weg,
  type Fehlerort,
} from '@/domain/lektion/modelle';

/**
 * Regeln und Sätze der kleinen Modelle. Dass die Zahlen dieselben sind wie in
 * echtem Python, prüft `scripts/verify_solutions.py` für jede Stellung.
 */
describe('Zuordnung der kleinen Modelle', () => {
  it('gibt jedem Modul genau ein Modell', () => {
    const slugs = Object.keys(MODELL_VON_LEKTION);
    for (const modul of rawCourse.modules) {
      const mitModell = modul.lessons.filter((lektion) => slugs.includes(lektion.slug));
      expect(
        mitModell.map((lektion) => lektion.slug),
        modul.slug,
      ).toHaveLength(1);
    }
    expect(slugs).toHaveLength(rawCourse.modules.length);
    expect(new Set(Object.values(MODELL_VON_LEKTION)).size).toBe(slugs.length);
  });

  it('liefert ohne Modell nichts, auch nicht für geerbte Namen', () => {
    expect(modellVonLektion('while-schleife')).toBe('drehtuer');
    expect(modellVonLektion('gibt-es-nicht')).toBeNull();
    expect(modellVonLektion('toString')).toBeNull();
  });
});

describe('Schreibweise von Python', () => {
  it('schreibt Kommazahlen und Listen wie print()', () => {
    expect(alsFloat(119)).toBe('119.0');
    expect(alsFloat(11.9)).toBe('11.9');
    expect(alsListe([])).toBe('[]');
    expect(alsListe(['Ada', 'Ben'])).toBe("['Ada', 'Ben']");
  });
});

describe('Fehlersuche', () => {
  it('baut den Fehler in genau eine Zeile ein', () => {
    const richtig = rechnung(3, 'keiner').zeilen;
    for (const [i, ort] of (['eingabe', 'verarbeitung', 'ausgabe'] as const).entries()) {
      const { zeilen } = rechnung(3, ort);
      expect(zeilen.map((zeile, n) => zeile !== richtig[n])).toEqual([0, 1, 2].map((n) => n === i));
    }
  });

  it('nennt jeden Fehler auch dann, wenn die Zahl zufällig klein bleibt', () => {
    for (let stunden = 1; stunden <= 8; stunden++) {
      for (const ort of ['eingabe', 'verarbeitung', 'ausgabe'] as Fehlerort[]) {
        const { ausgabe, richtig } = rechnung(stunden, ort);
        expect(ausgabe, `${stunden}, ${ort}`).not.toBe(richtig);
        expect(rechnungUrteil(stunden, ort)).toContain(`${ausgabe} statt ${richtig}`);
      }
    }
  });
});

describe('Tische', () => {
  it('teilt ohne Verlust auf', () => {
    for (let personen = 1; personen <= 24; personen++) {
      for (let plaetze = 2; plaetze <= 8; plaetze++) {
        const { volle, rest } = tischplan(personen, plaetze);
        expect(volle * plaetze + rest).toBe(personen);
        expect(rest).toBeLessThan(plaetze);
      }
    }
  });

  it('spricht Einzahl und Mehrzahl', () => {
    expect(tischUrteil(17, 6)).toBe('2 volle Tische, 5 Personen bleiben für den nächsten Tisch.');
    expect(tischUrteil(7, 6)).toBe('1 voller Tisch, 1 Person bleibt für den nächsten Tisch.');
    expect(tischUrteil(12, 6)).toContain('niemand bleibt übrig');
    expect(tischUrteil(3, 6)).toContain('Kein Tisch wird voll');
  });
});

describe('Treppe', () => {
  it('erreicht den Grundtarif nur mit der engen Grenze zuerst', () => {
    expect([800, 1000, 1100, 3000, 3100].map((v) => tarif(v, 'eng'))).toEqual([
      'Grundtarif',
      'Grundtarif',
      'Mitteltarif',
      'Mitteltarif',
      'Hochtarif',
    ]);
    for (let v = 0; v <= 5000; v += 100) expect(tarif(v, 'weit')).not.toBe('Grundtarif');
  });

  it('sagt genau dann, dass etwas falsch ist, wenn es falsch ist', () => {
    for (let v = 0; v <= 5000; v += 100) {
      const falsch = tarif(v, 'weit') !== tarif(v, 'eng');
      expect(treppenUrteil(v, 'weit').includes('richtig wäre'), String(v)).toBe(falsch);
      expect(treppenUrteil(v, 'eng')).not.toContain('richtig wäre');
    }
  });
});

describe('Drehtür', () => {
  it('hört auf, sobald die Prüfung Nein sagt', () => {
    expect(drehtuer(100, 30)).toEqual({ werte: [100, 70, 40, 10], endlos: false });
    expect(drehtuer(20, 0)).toEqual({ werte: [20], endlos: false });
    expect(drehtuer(30, 0)).toEqual({ werte: Array(DREHTUER_GRENZE).fill(30), endlos: true });
  });

  it('nennt null, einen, mehrere und endlos viele Durchläufe', () => {
    expect(drehtuerUrteil(20, 10)).toContain('Kein Durchlauf');
    expect(drehtuerUrteil(30, 10)).toContain('1 Durchlauf.');
    expect(drehtuerUrteil(100, 30)).toContain('3 Durchläufe. Bei 10');
    expect(drehtuerUrteil(100, 0)).toContain('Endlos');
  });
});

describe('Schließfächer', () => {
  it('nimmt das Ende nie mit', () => {
    expect(ausschnitt(1, 4)).toEqual([1, 2, 3]);
    expect(ausschnitt(4, 6).map((i) => UMSAETZE[i]!.tag)).toEqual(['Fr', 'Sa']);
    expect(ausschnitt(5, 2)).toEqual([]);
    expect(ausschnittUrteil(1, 4)).toBe('4 − 1 = 3 Fächer. Fach 4 gehört nicht mehr dazu.');
    expect(ausschnittUrteil(6, 7)).toBe(
      '7 − 6 = 1 Fach. Der Ausschnitt reicht bis zum letzten Fach.',
    );
    expect(ausschnittUrteil(3, 3)).toContain('leere Liste');
    expect(ausschnittUrteil(5, 2)).toContain('Einen Fehler gibt es dafür nicht');
  });
});

describe('Gästelisten', () => {
  it('trägt ein und aus, ohne die Reihenfolge zu ändern', () => {
    const ohne = gastUmtragen(GAESTE_START, 'montag', 'Ben');
    expect(ohne.montag).toEqual(['Ada', 'Cem']);
    expect(ohne.dienstag).toEqual(GAESTE_START.dienstag);
    expect(gastUmtragen(ohne, 'montag', 'Ben')).toEqual(GAESTE_START);
  });

  it('verknüpft wie die drei Zeichen', () => {
    expect(verknuepfe(GAESTE_START, '|')).toEqual([...GAESTE]);
    expect(verknuepfe(GAESTE_START, '&')).toEqual(['Ben']);
    expect(verknuepfe(GAESTE_START, '-')).toEqual(['Ada', 'Cem']);
  });

  it('beschreibt niemanden, eine Person und mehrere', () => {
    expect(gaesteUrteil({ montag: [], dienstag: [] }, '&')).toBe(
      'Niemand steht auf beiden Listen.',
    );
    expect(gaesteUrteil(GAESTE_START, '&')).toBe('Ben steht auf beiden Listen.');
    expect(gaesteUrteil(GAESTE_START, '-')).toBe(
      'Ada und Cem stehen am Montag, aber nicht am Dienstag.',
    );
    expect(gaesteUrteil(GAESTE_START, '|')).toContain('zählt trotzdem nur einmal');
    expect(gaesteUrteil({ montag: ['Ada'], dienstag: ['Ben'] }, '|')).not.toContain('nur einmal');
  });
});

describe('Automat', () => {
  it('gibt mit print() nichts zurück', () => {
    expect(bruttoText(100)).toBe('119.0');
    expect(bruttoText(10)).toBe('11.9');
    expect(automatUrteil(100, 'return')).toContain('119.0 liegt im Ausgabefach');
    expect(automatUrteil(100, 'print')).toContain('preis None');
  });
});

describe('Netz', () => {
  it('läuft nur ohne Netz und ohne Zahl nicht weiter', () => {
    for (const text of EINGABEN) {
      expect(weg(text, true).dahinter).toBe(true);
      expect(weg(text, false).dahinter).toBe(text === '12');
      expect(weg(text, false).aufgefangen).toBe(false);
    }
  });

  it('nennt die Eingabe, auch die leere', () => {
    expect(netzUrteil('sieben', true)).toContain('„sieben“ ist keine ganze Zahl');
    expect(netzUrteil('', false)).toContain('Ein leerer Text ist keine ganze Zahl');
    expect(netzUrteil('12', true)).toContain('Zahl 12');
  });
});
