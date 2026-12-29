import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import { LERNZIELE, pfadModulSlugs } from '@/domain/path/lernziel';
import {
  modellWerkstattClientConfigSchema,
  modellWerkstattConfigSchema,
  toModellWerkstattClientConfig,
  type ModellWerkstattConfig,
} from '@/domain/labs/modell-werkstatt-config';
import {
  adapterGewichte,
  bewerteAdapter,
  bewerteMehrheit,
  bewerteSpeicher,
  bewerteStelle,
  gewichteGb,
  klareMehrheit,
  kleinsterRang,
  messeSpeicher,
  wenigsteLaeufe,
} from '@/domain/fortgeschritten/werkstatt';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 19: Stellung am Ende des Kurses und nur im ganzen Kurs, keine
 * Produkt- und Anbieternamen, keine Rechtsaussagen, lösbare Aufgaben,
 * nachgerechnete Zahlen und die Modell-Werkstatt, deren Lösungen am Server
 * bleiben.
 */

const NEUE_KONZEPTE = [
  'feinabstimmung',
  'wissen-oder-verhalten',
  'adapter',
  'trainingsbeispiele-kuratieren',
  'vergessen-beim-anpassen',
  'quantisierung',
  'destillation',
  'modellgroesse-nach-aufgabe',
  'schrittweises-denken',
  'mehrheit-aus-mehreren-laeufen',
  'rechenzeit-bei-der-antwort',
  'begruendung-ist-kein-beweis',
  'mitte-des-kontexts',
  'multimodales-modell',
  'bilder-als-einfallstor',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'fortgeschrittene-techniken');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'modell-werkstatt');
const config: ModellWerkstattConfig = modellWerkstattConfigSchema.parse(lab?.config);
const text = JSON.stringify([modul, lab, konzepte.filter((k) => NEUE_KONZEPTE.includes(k.slug))]);
const lektion = (slug: string): string => {
  const gefunden = modul?.lessons.find((l) => l.slug === slug);
  if (!gefunden) throw new Error(`Lektion fehlt: ${slug}`);
  return JSON.stringify(gefunden);
};
const payloadVon = (slug: string): ExerciseContent['payload'] => {
  const gefunden = aufgaben.find((a) => a.slug === slug);
  if (!gefunden) throw new Error(`Aufgabe fehlt: ${slug}`);
  return gefunden.payload;
};
/** Deutsche Zahl aus einer Lückenantwort: 16.000 und 0,4. */
const zahl = (wert: string): number =>
  Number(wert.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));

function aufgabeDerArt<A extends ModellWerkstattConfig['aufgaben'][number]['art']>(
  art: A,
): Extract<ModellWerkstattConfig['aufgaben'][number], { art: A }> {
  const gefunden = config.aufgaben.find((a) => a.art === art);
  if (!gefunden) throw new Error(`Laboraufgabe fehlt: ${art}`);
  return gefunden as Extract<ModellWerkstattConfig['aufgaben'][number], { art: A }>;
}

describe('Modul „Fortgeschritten“', () => {
  it('ist veröffentlicht und steht am Ende des Kurses, hinter all seinen Voraussetzungen', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge.at(-1)).toBe('fortgeschrittene-techniken');
    expect(reihenfolge.at(-2)).toBe('ci-cd');
    expect(modul?.prerequisiteModuleSlugs).toEqual([
      'ml-grundlagen',
      'rag-wissen-mit-quellen',
      'evaluationen',
    ]);
    for (const v of modul?.prerequisiteModuleSlugs ?? []) {
      expect(reihenfolge.indexOf(v)).toBeLessThan(
        reihenfolge.indexOf('fortgeschrittene-techniken'),
      );
    }
  });

  it('ist optional: nur im ganzen Kurs, in keinem zugeschnittenen Pfad', () => {
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of LERNZIELE) {
      expect(pfadModulSlugs(ziel, alle).includes('fortgeschrittene-techniken'), ziel).toBe(
        ziel === 'DEVELOPER',
      );
    }
    expect(pfadModulSlugs('DEVELOPER', alle)).toEqual(alle);
  });

  it('führt die fünfzehn neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
    expect(modul?.lessons.flatMap((l) => l.primaryConceptSlugs)).toEqual(NEUE_KONZEPTE);
    for (const [i, slug] of NEUE_KONZEPTE.entries()) {
      const spaeter = NEUE_KONZEPTE.slice(i);
      for (const v of konzepte.find((k) => k.slug === slug)?.prerequisiteSlugs ?? []) {
        expect(spaeter).not.toContain(v);
      }
    }
  });

  it('hält den Kursgraphen ohne Fehler und Hinweise', () => {
    expect(validateCourseGraph({ course: kurs, concepts: konzepte, labs }).issues).toEqual([]);
  });

  it('übt jedes neue Konzept in mindestens einer Aufgabe', () => {
    const geuebt = new Set(aufgaben.flatMap((a) => a.conceptSlugs));
    for (const slug of NEUE_KONZEPTE) expect(geuebt).toContain(slug);
  });

  it('hat je Lektion vier Aufgaben in mindestens drei Formen und eine mit wenig Hilfe', () => {
    expect(modul?.lessons).toHaveLength(5);
    for (const l of modul?.lessons ?? []) {
      expect(l.exercises).toHaveLength(4);
      expect(new Set(l.exercises.map((e) => e.payload.kind)).size).toBeGreaterThanOrEqual(3);
      expect(Math.max(...l.exercises.map((e) => e.scaffoldLevel))).toBeGreaterThanOrEqual(5);
    }
  });

  it('nennt weder Anbieter noch Modelle noch Werkzeuge, Bibliotheken oder Verfahrensmarken', () => {
    expect(text).not.toMatch(
      /openai|anthropic|claude|gpt|gemini|mistral|llama|bert\b|chatgpt|deepseek|qwen|phi-\d/i,
    );
    expect(text).not.toMatch(/tensorflow|pytorch|keras|hugging|vllm|ollama|cuda|jupyter/i);
    expect(text).not.toMatch(/google|microsoft|meta\b|amazon|nvidia|apple/i);
    // Namen einzelner Verfahren aus Fachartikeln bleiben in docs/QUELLEN.md.
    expect(text).not.toMatch(/\bq?lora\b|gptq|\bint8\b|\bnf4\b|\bvit\b/i);
  });

  it('macht keine Rechtsaussagen und nutzt harmlose Beispiele', () => {
    expect(text).not.toMatch(/\bArt\. \d|DSGVO|KI-Verordnung|Hochrisiko|Datenschutzgesetz/);
    expect(text).not.toMatch(/Bewerb|Kredit|Polizei|Gesichtserkennung|Patient|Diagnose/);
  });

  it('rechnet die Beispiele der Lektionen so wie die Werkstatt', () => {
    // Adapter: 2 mal 1.000 mal 8 von einer Million.
    expect(adapterGewichte(1000, 8)).toBe(16_000);
    expect(adapterGewichte(1000, 8) / 1_000_000).toBe(0.016);
    expect(lektion('schlank-anpassen')).toContain('also 16.000 Gewichte');
    expect(lektion('schlank-anpassen')).toContain('1,6 Prozent');
    // Speicher: 8 Milliarden Gewichte mit 16, 8 und 4 Bit, dazu 2 GB Kontext.
    expect([16, 8, 4].map((b) => gewichteGb(8, b))).toEqual([16, 8, 4]);
    expect(gewichteGb(8, 8) + 2).toBe(10);
    const verkleinern = lektion('modelle-verkleinern');
    for (const teil of ['also 16 Milliarden Byte oder 16 GB', 'Das sind 8 GB', '10 GB passen']) {
      expect(verkleinern).toContain(teil);
    }
    // Fliesen: 3 mal 20 mal 5, dazu 10 Prozent. Fünf Läufe mit je 200 Token.
    expect(3 * 20 * 5).toBe(300);
    expect(300 + 300 / 10).toBe(330);
    expect(klareMehrheit(['330', '330', '300', '330', '330'], 5)).toBe('330');
    expect(5 * 200).toBe(10 * 100);
    const nachdenken = lektion('nachdenken-lassen');
    for (const teil of ['300 plus 30 gleich 330', '1.000 Token, also zehnmal so viel']) {
      expect(nachdenken).toContain(teil);
    }
  });

  it.each([
    // 2 mal 2.000 mal 4 von 2.000 mal 2.000, in Prozent.
    ['ft-adapter-rechnen', [adapterGewichte(2000, 4), 2000 * 2000, (16_000 / 4_000_000) * 100]],
    // 30 Milliarden Gewichte mit 16 und mit 4 Bit.
    ['ft-speicher-rechnen', [gewichteGb(30, 16), gewichteGb(30, 4)]],
    // Sieben Läufe zu je 300 Token, fünf Stimmen für 48.
    ['ft-laeufe-rechnen', [7 * 300, 48, 5]],
    // 30 und 5 Seiten zu je 600 Token und der Unterschied.
    ['ft-kontext-kosten', [30 * 600, 5 * 600, 25 * 600]],
  ])('%s: rechnet richtig', (slug, erwartet) => {
    const payload = payloadVon(slug);
    if (payload.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    const zahlen = payload.blanks.map((b) => zahl(b.accepted[0] ?? ''));
    for (const [i, wert] of erwartet.entries()) expect(zahlen[i]).toBeCloseTo(wert, 10);
  });

  it('wählt in den Auswahlaufgaben, was die Rechnung ergibt', () => {
    const rang = payloadVon('ft-rang-waehlen');
    if (rang.kind !== 'singleChoice') throw new Error('Auswahl fehlt.');
    const raenge = [
      { rang: 2, treffer: 78 },
      { rang: 4, treffer: 88 },
      { rang: 8, treffer: 89 },
      { rang: 32, treffer: 89 },
    ];
    expect(kleinsterRang({ breite: 1000, faelle: 100, ziel: 85, raenge })).toBe(4);
    expect(rang.correctOptionId).toBe('r4');

    const stufe = payloadVon('ft-stufe-waehlen');
    if (stufe.kind !== 'singleChoice') throw new Error('Auswahl fehlt.');
    const karte = {
      milliardenGewichte: 20,
      zuschlagGb: 3,
      kartenGb: 24,
      faelle: 100,
      ziel: 90,
      stufen: [
        { bits: 16, treffer: 92 },
        { bits: 8, treffer: 92 },
        { bits: 4, treffer: 89 },
        { bits: 3, treffer: 78 },
      ],
    };
    const loesend = karte.stufen.filter((s) => bewerteSpeicher(karte, s.bits)?.geloest);
    expect(loesend.map((s) => s.bits)).toEqual([8]);
    expect(messeSpeicher(karte, 16)?.gesamtGb).toBe(43);
    expect(stufe.correctOptionId).toBe('b8');
  });

  it.each(aufgaben.map((a) => [a.slug, a] as const))(
    '%s: Musterlösung besteht, falsche Antwort nicht',
    (_slug, aufgabe) => {
      const note = (richtig: boolean): string =>
        gradeSubmission({ payload: aufgabe.payload, submission: abgabe(aufgabe.payload, richtig) })
          .outcome;
      expect(note(true)).toBe('PASSED');
      expect(note(false)).not.toBe('PASSED');
    },
  );
});

describe('Modell-Werkstatt', () => {
  it('nutzt die neue Lab-Art, hat vier Aufgabenarten und ist nur mit neuen Konzepten verknüpft', () => {
    expect(lab?.kind).toBe('MODEL_WORKSHOP');
    expect(config.aufgaben.map((a) => a.art)).toEqual([
      'adapter',
      'speicher',
      'mehrheit',
      'stelle',
    ]);
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Lösung an den Browser', () => {
    const oeffentlich = modellWerkstattClientConfigSchema.parse(
      toModellWerkstattClientConfig(lab?.config),
    );
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('Adapter: Rang 8 reicht, größere kosten das Zwei- bis Achtfache für höchstens einen Fall', () => {
    const a = aufgabeDerArt('adapter');
    expect(kleinsterRang(a)).toBe(a.loesung.rang);
    expect(a.loesung.rang).toBe(8);
    const acht = bewerteAdapter(a, 8)!.messung;
    expect(acht.gewichte).toBe(16_000);
    expect(acht.anteil).toBe(0.016);
    expect(a.fazit).toContain('16.000 Gewichten, also 1,6 Prozent');
    const groesser = a.raenge.filter((r) => r.rang > 8);
    expect(groesser.map((r) => adapterGewichte(a.breite, r.rang) / acht.gewichte)).toEqual([2, 8]);
    for (const r of groesser) expect(r.treffer - acht.treffer).toBeLessThanOrEqual(1);
    // Die Startwahl erreicht das Ziel schon, ist aber zu groß.
    expect(bewerteAdapter(a, a.start.rang)?.messung.erreicht).toBe(true);
  });

  it('Speicher: nur 4 Bit passt und reicht', () => {
    const a = aufgabeDerArt('speicher');
    const gesamt = a.stufen.map((s) => messeSpeicher(a, s.bits)!.gesamtGb);
    expect(gesamt).toEqual([30, 16, 9, 7.25]);
    expect(a.stufen.filter((s) => bewerteSpeicher(a, s.bits)?.geloest).map((s) => s.bits)).toEqual([
      4,
    ]);
    expect(a.fazit).toContain('7 GB plus 2 GB');
    expect(a.fazit).toContain('braucht aber 16 GB');
  });

  it('Mehrheit: drei Läufe streiten, fünf ergeben die richtige Mehrheit', () => {
    const a = aufgabeDerArt('mehrheit');
    expect(230 / 20).toBe(11.5);
    expect(a.fazit).toContain('11,5');
    expect(new Set(a.laeufe.slice(0, 3)).size).toBe(3);
    expect(klareMehrheit(a.laeufe, 3)).toBeNull();
    expect(wenigsteLaeufe(a)).toBe(5);
    expect(bewerteMehrheit(a, 5)?.messung.stimmen[0]).toEqual({ antwort: a.richtig, stimmen: 3 });
    expect(bewerteMehrheit(a, 1)?.messung.mehrheit).not.toBe(a.richtig);
  });

  it('Stelle: Anfang vor Ende vor Mitte, nur der Anfang erreicht das Ziel', () => {
    const a = aufgabeDerArt('stelle');
    const anfang = a.treffer[0]!;
    const ende = a.treffer.at(-1)!;
    const mitte = Math.min(...a.treffer);
    expect(a.treffer.indexOf(mitte)).toBe(Math.floor(a.seiten / 2));
    expect(anfang).toBeGreaterThan(ende);
    expect(ende).toBeGreaterThan(mitte);
    for (const zahl of [anfang, ende, mitte]) expect(a.fazit).toContain(String(zahl));
    const loesend = a.treffer.map((_, i) => i + 1).filter((s) => bewerteStelle(a, s)?.geloest);
    expect(loesend).toEqual([1]);
  });
});
