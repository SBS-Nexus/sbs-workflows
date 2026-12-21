import { describe, expect, it } from 'vitest';
import {
  abweichung,
  alsEuro,
  alsFehlerwert,
  alsDezimal,
  alsKomma,
  bewerteDaten,
  bewerteLernrate,
  guenstigsteSchwelle,
  kurvenwert,
  lernverlauf,
  messeDaten,
  messeKurve,
  messeSchwelle,
  passeKurve,
  wahrheitsmatrix,
} from '@/domain/ml/modell';
import { mlModellConfigSchema, toMlModellClientConfig } from '@/domain/labs/ml-modell-config';
import { labs } from '@/content/labs';

/** Stufe 3: der Rechenkern des Modell-Labors und die Prüfung seiner Konfiguration. */

describe('Zahlen anzeigen', () => {
  it('schreibt deutsch, ohne negative Null, und hält winzige Werte lesbar', () => {
    expect(alsKomma(2.678, 2)).toBe('2,68');
    expect(alsKomma(-0.0001, 2)).toBe('0,00');
    // Eingestellte Werte so kurz wie gewählt: 0,3 statt 0,30 und 0,01 statt 0,0100.
    expect(alsDezimal(0.3)).toBe('0,3');
    expect(alsDezimal(0.01)).toBe('0,01');
    expect(alsDezimal(1.1)).toBe('1,1');
    expect(alsDezimal(2)).toBe('2');
    expect(alsEuro(1220)).toBe('1.220 €');
    expect(alsFehlerwert(0.00000009)).toBe('unter 0,0001');
    expect(alsFehlerwert(345.04)).toBe('345,0');
  });
});

describe('Gradientenabstieg', () => {
  const aufgabe = { ziel: 3, startGewicht: 0, schritte: 10, grenze: 0.01 };

  it('verkürzt den Abstand je Schritt um den Faktor 1 − 2 · Lernrate', () => {
    const verlauf = lernverlauf(aufgabe, 0.1);
    expect(verlauf).toHaveLength(11);
    expect(verlauf[0]).toEqual({ schritt: 0, gewicht: 0, fehler: 9 });
    for (let i = 1; i < verlauf.length; i++) {
      expect(verlauf[i]!.gewicht - 3).toBeCloseTo((verlauf[i - 1]!.gewicht - 3) * 0.8, 12);
    }
  });

  it('unterscheidet zu langsam, angekommen, pendelnd und wachsend', () => {
    expect(bewerteLernrate(aufgabe, 0.01).verhalten).toBe('zu-langsam');
    expect(bewerteLernrate(aufgabe, 0.3).verhalten).toBe('angekommen');
    expect(bewerteLernrate(aufgabe, 0.9).verhalten).toBe('pendelt');
    expect(bewerteLernrate(aufgabe, 1.1).verhalten).toBe('waechst');
    expect(bewerteLernrate(aufgabe, 0.3).geloest).toBe(true);
  });
});

describe('Kurve nach den kleinsten Quadraten', () => {
  const bereich = { von: 0, bis: 10 };

  it('trifft eine echte Parabel exakt und rechnet ihre Werte zurück', () => {
    const parabel = (x: number): number => 2 + 3 * x - 0.5 * x * x;
    const punkte = [0, 2, 3, 5, 7, 10].map((x) => ({ x, y: parabel(x) }));
    const k = passeKurve(punkte, 2, bereich);
    for (const x of [1, 4, 6, 9]) expect(kurvenwert(k, x, bereich)).toBeCloseTo(parabel(x), 9);
    expect(abweichung(k, punkte, bereich)).toBeCloseTo(0, 9);
  });

  it('legt eine Gerade durch die Mitte verrauschter Punkte', () => {
    const punkte = [
      { x: 0, y: 1 },
      { x: 0, y: -1 },
      { x: 10, y: 11 },
      { x: 10, y: 9 },
    ];
    const k = passeKurve(punkte, 1, bereich);
    expect(kurvenwert(k, 5, bereich)).toBeCloseTo(5, 9);
    expect(abweichung(k, punkte, bereich)).toBeCloseTo(1, 9);
  });

  it('verlangt mehr Punkte als den Grad', () => {
    expect(() =>
      passeKurve(
        [
          { x: 1, y: 1 },
          { x: 2, y: 2 },
        ],
        2,
        bereich,
      ),
    ).toThrow();
  });

  it('misst Training, Validierung und Test getrennt', () => {
    const gerade = (x: number): number => 2 * x;
    const m = messeKurve(
      {
        bereich,
        grade: [1],
        training: [0, 5, 10].map((x) => ({ x, y: gerade(x) })),
        validierung: [{ x: 2, y: 5 }],
        test: [{ x: 8, y: 16 }],
      },
      1,
    );
    expect(m.training).toBeCloseTo(0, 9);
    expect(m.validierung).toBeCloseTo(1, 9);
    expect(m.test).toBeCloseTo(0, 9);
  });
});

describe('Schwelle und Wahrheitsmatrix', () => {
  const faelle = [
    { id: 'a', wert: 0.9, positiv: true },
    { id: 'b', wert: 0.5, positiv: true },
    { id: 'c', wert: 0.5, positiv: false },
    { id: 'd', wert: 0.1, positiv: false },
  ];

  it('schlägt Alarm, sobald der Wert die Schwelle erreicht', () => {
    expect(wahrheitsmatrix(faelle, 0.5)).toEqual({
      gefunden: 2,
      fehlalarm: 1,
      uebersehen: 0,
      durchgelassen: 1,
    });
  });

  it('rechnet Trefferquote, Präzision, Genauigkeit und Kosten', () => {
    const m = messeSchwelle(
      { faelle, schwellen: [0.5], kosten: { fehlalarm: 10, uebersehen: 100 } },
      0.6,
    );
    expect(m.trefferquote).toBe(0.5);
    expect(m.praezision).toBe(1);
    expect(m.genauigkeit).toBe(0.75);
    expect(m.kosten).toBe(100);
    const ohneAlarm = messeSchwelle(
      { faelle, schwellen: [0.95], kosten: { fehlalarm: 10, uebersehen: 100 } },
      0.95,
    );
    expect(ohneAlarm.praezision).toBeNull();
  });

  it('meldet keine günstigste Schwelle, wenn zwei gleich viel kosten', () => {
    expect(
      guenstigsteSchwelle({
        faelle,
        schwellen: [0.4, 0.6],
        kosten: { fehlalarm: 100, uebersehen: 100 },
      }),
    ).toBeNull();
  });
});

describe('Daten je Gruppe', () => {
  const aufgabe = {
    gruppen: [
      { id: 'a', name: 'Gruppe A', anteil: 0.9 },
      { id: 'b', name: 'Gruppe B', anteil: 0.1 },
    ],
    hoechstfehler: 0.1,
    optionen: [
      { id: 'x', fehler: { a: 0.05, b: 0.5 } },
      { id: 'y', fehler: { a: 0.08, b: 0.09 } },
    ],
  };

  it('gewichtet den Gesamtwert mit den Anteilen', () => {
    expect(messeDaten(aufgabe, 'x')?.gesamt).toBeCloseTo(0.095, 12);
    expect(messeDaten(aufgabe, 'fehlt')).toBeNull();
  });

  it('nennt die Gruppe über der Grenze und sagt, wenn der Gesamtwert sie verdeckt', () => {
    const x = bewerteDaten(aufgabe, 'x')!;
    expect(x.geloest).toBe(false);
    expect(x.erklaerung).toContain('Gruppe B 50,0 %');
    expect(x.erklaerung).toContain('verdeckt');
    expect(bewerteDaten(aufgabe, 'y')?.geloest).toBe(true);
  });
});

describe('Konfiguration des Modell-Labors', () => {
  const echt = structuredClone(labs.find((l) => l.slug === 'modell-labor')?.config) as Record<
    string,
    unknown
  > & { aufgaben: Record<string, unknown>[] };
  const mit = (art: string, aenderung: Record<string, unknown>): unknown => ({
    ...echt,
    aufgaben: echt.aufgaben.map((a) => (a.art === art ? { ...a, ...aenderung } : a)),
  });
  const meldungen = (wert: unknown): string[] => {
    const r = mlModellConfigSchema.safeParse(wert);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };

  it('nimmt das echte Labor an', () => {
    expect(meldungen(echt)).toEqual([]);
  });

  it('lehnt eine Startwahl ab, die schon löst', () => {
    expect(meldungen(mit('lernrate', { start: { lernrate: 0.3 } }))).toContain(
      'Die Startwahl löst die Aufgabe bereits.',
    );
  });

  it('lehnt eine Musterlösung ab, die nicht löst', () => {
    expect(meldungen(mit('schwelle', { loesung: { schwelle: 0.5 } }))).toContain(
      'Die Musterlösung löst die Aufgabe nicht.',
    );
  });

  it('verlangt genau eine lösende Wahl', () => {
    expect(meldungen(mit('lernrate', { lernraten: [0.01, 0.3, 0.35, 1.1] }))).toContain(
      'Genau eine Wahl soll lösen, es sind 2.',
    );
  });

  it('lehnt Grade ab, für die es zu wenige Trainingspunkte gibt', () => {
    const kurve = echt.aufgaben.find((a) => a.art === 'kurve') as { training: unknown[] };
    expect(meldungen(mit('kurve', { training: kurve.training.slice(0, 4) }))).toContain(
      'Ein Grad braucht mehr verschiedene Trainingspunkte, als es gibt.',
    );
  });

  it('verlangt Anteile, die zusammen 1 ergeben', () => {
    expect(
      meldungen(
        mit('daten', {
          gruppen: [
            { id: 'tag', name: 'Tagschicht', anteil: 0.7 },
            { id: 'nacht', name: 'Nachtschicht', anteil: 0.25 },
          ],
        }),
      ),
    ).toContain('Die Anteile ergeben zusammen nicht 1.');
  });

  it('lehnt eine Wahl ab, die nicht zur Auswahl steht', () => {
    expect(meldungen(mit('daten', { start: { option: 'gibt-es-nicht' } }))).toContain(
      'Die Startwahl steht nicht zur Auswahl.',
    );
  });

  it('gibt dem Browser alles außer den Musterlösungen', () => {
    const oeffentlich = toMlModellClientConfig(echt);
    expect(oeffentlich.aufgaben).toHaveLength(4);
    for (const a of oeffentlich.aufgaben) expect(a).not.toHaveProperty('loesung');
    expect(() => toMlModellClientConfig(mit('lernrate', { start: { lernrate: 0.3 } }))).toThrow();
  });
});
