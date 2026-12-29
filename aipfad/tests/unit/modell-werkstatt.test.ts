import { describe, expect, it } from 'vitest';
import {
  adapterGewichte,
  alsAnteil,
  alsKurz,
  alsZahl,
  bewerteAdapter,
  bewerteMehrheit,
  bewerteSpeicher,
  bewerteStelle,
  gewichteGb,
  klareMehrheit,
  kleinsterRang,
  lageDerStelle,
  messeSpeicher,
  wenigsteLaeufe,
  zaehleStimmen,
} from '@/domain/fortgeschritten/werkstatt';
import {
  modellWerkstattConfigSchema,
  toModellWerkstattClientConfig,
} from '@/domain/labs/modell-werkstatt-config';
import { labs } from '@/content/labs';

/** Stufe 19: der Rechenkern der Modell-Werkstatt und die Prüfung ihrer Konfiguration. */

describe('Zahlen anzeigen', () => {
  it('schreibt Tausenderpunkte, kurze Kommazahlen und Anteile', () => {
    expect(alsZahl(16000)).toBe('16.000');
    expect(alsZahl(4_000_000)).toBe('4.000.000');
    expect(alsZahl(800)).toBe('800');
    expect(alsZahl(-1200)).toBe('-1.200');
    expect(alsKurz(5.25)).toBe('5,25');
    expect(alsKurz(7)).toBe('7');
    expect(alsAnteil(0.016)).toBe('1,6 %');
    expect(alsAnteil(0.128)).toBe('12,8 %');
  });
});

describe('Adapter', () => {
  const a = {
    breite: 1000,
    faelle: 100,
    ziel: 90,
    raenge: [
      { rang: 2, treffer: 81 },
      { rang: 8, treffer: 90 },
      { rang: 16, treffer: 91 },
    ],
  };

  it('rechnet zwei schmale Matrizen: 2 mal Breite mal Rang', () => {
    expect(adapterGewichte(1000, 8)).toBe(16_000);
    expect(adapterGewichte(2000, 4)).toBe(16_000);
    expect(bewerteAdapter(a, 8)?.messung.anteil).toBeCloseTo(0.016, 12);
  });

  it('löst nur mit dem kleinsten Rang, der das Ziel erreicht', () => {
    expect(kleinsterRang(a)).toBe(8);
    expect(bewerteAdapter(a, 2)?.erklaerung).toContain('zu schmal');
    expect(bewerteAdapter(a, 16)?.geloest).toBe(false);
    expect(bewerteAdapter(a, 16)?.erklaerung).toContain('kleinerer Rang');
    expect(bewerteAdapter(a, 8)?.geloest).toBe(true);
    expect(bewerteAdapter(a, 3)).toBeNull();
    expect(kleinsterRang({ ...a, ziel: 95 })).toBeNull();
  });
});

describe('Speicher', () => {
  const a = {
    milliardenGewichte: 14,
    zuschlagGb: 2,
    kartenGb: 12,
    faelle: 100,
    ziel: 88,
    stufen: [
      { bits: 16, treffer: 92 },
      { bits: 4, treffer: 90 },
      { bits: 3, treffer: 81 },
    ],
  };

  it('teilt Bits durch 8 und rechnet in GB zu einer Milliarde Byte', () => {
    expect(gewichteGb(8, 16)).toBe(16);
    expect(gewichteGb(8, 8)).toBe(8);
    expect(gewichteGb(30, 4)).toBe(15);
    expect(messeSpeicher(a, 3)?.gesamtGb).toBe(7.25);
  });

  it('verlangt, dass es passt und die Prüfung reicht', () => {
    expect(bewerteSpeicher(a, 16)?.erklaerung).toContain('Die Karte hat nur 12 GB.');
    expect(bewerteSpeicher(a, 3)?.erklaerung).toContain('zu viel Qualität');
    expect(bewerteSpeicher(a, 4)?.geloest).toBe(true);
    expect(bewerteSpeicher(a, 8)).toBeNull();
    // Genau auf die Karte passt noch.
    expect(messeSpeicher({ ...a, kartenGb: 9 }, 4)?.passt).toBe(true);
  });
});

describe('Mehrheit aus mehreren Läufen', () => {
  const laeufe = ['b', 'a', 'c', 'a', 'a', 'b', 'a'];

  it('zählt die ersten Läufe, die häufigste Antwort zuerst', () => {
    expect(zaehleStimmen(laeufe, 5)).toEqual([
      { antwort: 'a', stimmen: 3 },
      { antwort: 'b', stimmen: 1 },
      { antwort: 'c', stimmen: 1 },
    ]);
    // Bei Gleichstand gilt die Reihenfolge des ersten Auftretens.
    expect(zaehleStimmen(laeufe, 2).map((s) => s.antwort)).toEqual(['b', 'a']);
  });

  it('verlangt mehr als die Hälfte der Stimmen', () => {
    expect(klareMehrheit(laeufe, 1)).toBe('b');
    expect(klareMehrheit(laeufe, 2)).toBeNull();
    expect(klareMehrheit(laeufe, 3)).toBeNull();
    expect(klareMehrheit(laeufe, 5)).toBe('a');
    expect(klareMehrheit(['a', 'b', 'a', 'b'], 4)).toBeNull();
  });

  it('löst nur mit den wenigsten Läufen, deren Mehrheit stimmt', () => {
    const a = { richtig: 'a', tokenJeLauf: 800, laeufe, anzahlen: [1, 3, 5, 7] };
    expect(wenigsteLaeufe(a)).toBe(5);
    expect(bewerteMehrheit(a, 1)?.erklaerung).toContain('hier liegt er falsch');
    expect(bewerteMehrheit(a, 3)?.erklaerung).toContain('keine Antwort mehr als die Hälfte');
    expect(bewerteMehrheit(a, 5)?.geloest).toBe(true);
    expect(bewerteMehrheit(a, 5)?.messung.token).toBe(4000);
    expect(bewerteMehrheit(a, 7)?.geloest).toBe(false);
    expect(bewerteMehrheit(a, 2)).toBeNull();
    expect(
      bewerteMehrheit({ ...a, richtig: 'b', laeufe: ['a', 'a', 'a'], anzahlen: [1, 3] }, 3)
        ?.erklaerung,
    ).toContain('das ist falsch');
  });
});

describe('Stelle im Kontext', () => {
  const a = { seiten: 3, faelle: 100, ziel: 80, treffer: [85, 57, 78] };

  it('benennt Anfang, Mitte und Ende', () => {
    expect([1, 2, 3].map((s) => lageDerStelle(s, 3))).toEqual(['Anfang', 'Mitte', 'Ende']);
  });

  it('misst die gewählte Stelle und weist in der Mitte auf das Problem hin', () => {
    expect(bewerteStelle(a, 1)?.geloest).toBe(true);
    expect(bewerteStelle(a, 2)?.erklaerung).toContain('schlechter genutzt');
    expect(bewerteStelle(a, 3)?.erklaerung).toContain('anderen Seite');
    expect(bewerteStelle(a, 0)).toBeNull();
    expect(bewerteStelle(a, 4)).toBeNull();
    expect(bewerteStelle(a, 1.5)).toBeNull();
  });
});

describe('Konfiguration der Modell-Werkstatt', () => {
  const echt = structuredClone(labs.find((l) => l.slug === 'modell-werkstatt')?.config) as Record<
    string,
    unknown
  > & { aufgaben: Record<string, unknown>[] };
  const mit = (art: string, aenderung: Record<string, unknown>): unknown => ({
    ...echt,
    aufgaben: echt.aufgaben.map((a) => (a.art === art ? { ...a, ...aenderung } : a)),
  });
  const meldungen = (wert: unknown): string[] => {
    const r = modellWerkstattConfigSchema.safeParse(wert);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };

  it('nimmt die echte Werkstatt an', () => {
    expect(meldungen(echt)).toEqual([]);
  });

  it('lehnt eine Startwahl ab, die schon löst', () => {
    expect(meldungen(mit('adapter', { start: { rang: 8 } }))).toContain(
      'Die Startwahl löst die Aufgabe bereits.',
    );
  });

  it('lehnt eine Musterlösung ab, die nicht löst', () => {
    expect(meldungen(mit('speicher', { loesung: { bits: 8 } }))).toContain(
      'Die Musterlösung löst die Aufgabe nicht.',
    );
  });

  it('verlangt genau eine lösende Wahl', () => {
    expect(meldungen(mit('stelle', { ziel: 75 }))).toContain(
      'Genau eine Wahl soll lösen, es sind 2.',
    );
  });

  it('verlangt einen Wert je Seite und eine richtige Antwort, die vorkommt', () => {
    expect(meldungen(mit('stelle', { seiten: 10 }))).toContain(
      'Es braucht genau einen Wert je Seite.',
    );
    expect(meldungen(mit('mehrheit', { richtig: '13 Kisten' }))).toContain(
      'Die richtige Antwort kommt in keinem Lauf vor.',
    );
  });

  it('lehnt eine Wahl ab, die nicht zur Auswahl steht', () => {
    expect(meldungen(mit('mehrheit', { start: { anzahl: 2 } }))).toContain(
      'Die Startwahl steht nicht zur Auswahl.',
    );
  });

  it('gibt dem Browser alles außer den Musterlösungen', () => {
    const oeffentlich = toModellWerkstattClientConfig(echt);
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(() => toModellWerkstattClientConfig(mit('adapter', { start: { rang: 8 } }))).toThrow();
  });
});
