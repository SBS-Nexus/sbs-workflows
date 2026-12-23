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
  mlModellClientConfigSchema,
  mlModellConfigSchema,
  toMlModellClientConfig,
  type MlModellConfig,
} from '@/domain/labs/ml-modell-config';
import {
  besterGrad,
  bewerteDaten,
  bewerteKurve,
  bewerteLernrate,
  bewerteSchwelle,
  genauesteSchwelle,
  guenstigsteSchwelle,
  lernverlauf,
  messeDaten,
  messeKurve,
  messeSchwelle,
} from '@/domain/ml/modell';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 3: Stellung im Kurs und in den Pfaden, keine Produkt- und
 * Anbieternamen, keine Rechtsaussagen, lösbare Aufgaben, nachgerechnete Zahlen
 * und das Modell-Labor, dessen Lösungen am Server bleiben.
 */

const NEUE_KONZEPTE = [
  'ki-ml-deep-learning',
  'lernen-aus-beispielen',
  'fehlermass',
  'gradientenabstieg',
  'neuronales-netz',
  'datenaufteilung',
  'ueberanpassung',
  'datenleck',
  'fehlerarten',
  'entscheidungsschwelle',
  'verzerrung-durch-daten',
  'datenverschiebung',
  'vortraining-und-anpassung',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ml-grundlagen');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'modell-labor');
const config: MlModellConfig = mlModellConfigSchema.parse(lab?.config);
const text = JSON.stringify([modul, lab]);
const lektion = (slug: string): string => {
  const gefunden = modul?.lessons.find((l) => l.slug === slug);
  if (!gefunden) throw new Error(`Lektion fehlt: ${slug}`);
  return JSON.stringify(gefunden);
};
function aufgabeDerArt<A extends MlModellConfig['aufgaben'][number]['art']>(
  art: A,
): Extract<MlModellConfig['aufgaben'][number], { art: A }> {
  const gefunden = config.aufgaben.find((a) => a.art === art);
  if (!gefunden) throw new Error(`Laboraufgabe fehlt: ${art}`);
  return gefunden as Extract<MlModellConfig['aufgaben'][number], { art: A }>;
}

describe('Modul „Maschinelles Lernen“', () => {
  it('ist veröffentlicht und steht zwischen „KI verantwortungsvoll einsetzen“ und Git', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    const position = reihenfolge.indexOf('ml-grundlagen');
    expect(reihenfolge[position - 1]).toBe('ki-verantwortung');
    expect(reihenfolge[position + 1]).toBe('git-grundlagen');
  });

  it('baut auf den LLM-Grundlagen auf und gehört zu allen Pfaden außer dem für Entscheider:innen', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual(['llm-grundlagen']);
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of LERNZIELE) {
      expect(pfadModulSlugs(ziel, alle).includes('ml-grundlagen'), ziel).toBe(
        ziel !== 'LEADERSHIP',
      );
    }
    // Ohne Code, Terminal und spätere Themen: Das Modul trägt sich nach dem Kern selbst.
    expect(text).not.toMatch(/\bMCP\b|\bAgent|\bRAG\b|Tool Calling|Terminal|\bgit\b/i);
  });

  it('führt die dreizehn neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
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

  it('nennt weder Anbieter noch Modelle noch Werkzeuge oder Bibliotheken', () => {
    expect(text).not.toMatch(
      /openai|anthropic|claude|gpt|gemini|mistral|llama|bert\b|alphago|imagenet|chatgpt/i,
    );
    expect(text).not.toMatch(/tensorflow|pytorch|keras|scikit|sklearn|pandas|numpy|jupyter/i);
    expect(text).not.toMatch(/google|microsoft|meta\b|amazon|nvidia/i);
  });

  it('macht keine Rechtsaussagen und nutzt harmlose Beispiele', () => {
    expect(text).not.toMatch(/\bArt\. \d|DSGVO|KI-Verordnung|Hochrisiko|Diskriminierungsverbot/);
    // Keine Beispiele aus Personalauswahl, Kreditvergabe oder Strafverfolgung.
    expect(text).not.toMatch(/Bewerb|Kredit|Polizei|Gesichtserkennung/);
  });

  it('rechnet den Gradientenabstieg der Lektion so wie das Labor', () => {
    const aufgabe = { ziel: 3, startGewicht: 0, schritte: 10, grenze: 0.01 };
    const ende = (rate: number) => lernverlauf(aufgabe, rate).at(-1)!;
    expect(ende(0.1).gewicht).toBeCloseTo(2.68, 2);
    expect(ende(0.1).fehler).toBeCloseTo(0.1, 1);
    expect(ende(0.01).gewicht).toBeCloseTo(0.55, 2);
    expect(Math.round(ende(0.01).fehler)).toBe(6);
    expect(ende(1.1).fehler).toBeGreaterThan(300);
    const beispiel = lektion('wie-ein-modell-lernt');
    expect(beispiel).toContain('etwa 2,68');
    expect(beispiel).toContain('Der Fehler ist noch etwa 6.');
    expect(beispiel).toContain('über 300');
  });

  it('rechnet Genauigkeit, Trefferquote und Kosten der Dichtungen richtig', () => {
    // 1.000 Dichtungen, 10 defekt. Schwelle 0,5: 1 gefunden, 9 übersehen, 0 Fehlalarme.
    expect((1 + 990) / 1000).toBe(0.991);
    expect(1 / 10).toBe(0.1);
    // Schwelle 0,2: 8 gefunden, 2 übersehen, 30 Fehlalarme.
    expect((8 + 960) / 1000).toBe(0.968);
    expect(9 * 400).toBe(3600);
    expect(2 * 400 + 30 * 5).toBe(950);
    const beispiel = lektion('fehlalarm-oder-uebersehen');
    for (const zahl of ['99,1 Prozent', '96,8 Prozent', '3.600 Euro', '950 Euro']) {
      expect(beispiel).toContain(zahl);
    }
  });

  it('rechnet den Gesamtwert der Schichten so wie das Labor', () => {
    const daten = aufgabeDerArt('daten');
    expect(messeDaten(daten, 'wie-bisher')?.gesamt).toBeCloseTo(0.0825, 10);
    expect(lektion('daten-praegen-das-modell')).toContain('nur gut 8 Prozent');
  });

  it.each([
    // Lernrate 0,1 mal Gefälle 4, dazu das Gewicht 2.
    ['ml-schritt-rechnen', [0.1 * 4, 2 + 0.1 * 4]],
    // 6 von 8 Fälschungen gefunden, 4 der 10 Meldungen falsch.
    ['ml-trefferquote-rechnen', [6, (6 / 8) * 100, 10 - 6]],
    // 3 % von 900 und 30 % von 100, zusammen von 1.000.
    ['ml-gesamtwert-rechnen', [27, 30, ((27 + 30) / 1000) * 100]],
  ])('%s: rechnet richtig', (slug, erwartet) => {
    const payload = aufgaben.find((a) => a.slug === slug)?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    const zahlen = payload.blanks.map((b) => Number((b.accepted[0] ?? '').replace(',', '.')));
    for (const [i, wert] of erwartet.entries()) expect(zahlen[i]).toBeCloseTo(wert, 10);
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

describe('Modell-Labor', () => {
  it('nutzt die neue Lab-Art, hat vier Aufgabenarten und ist nur mit neuen Konzepten verknüpft', () => {
    expect(lab?.kind).toBe('ML_MODEL');
    expect(config.aufgaben.map((a) => a.art)).toEqual(['lernrate', 'kurve', 'schwelle', 'daten']);
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Lösung an den Browser', () => {
    const oeffentlich = mlModellClientConfigSchema.parse(toMlModellClientConfig(lab?.config));
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('Lernrate: nur 0,3 kommt an, die anderen scheitern auf ihre Art', () => {
    const a = aufgabeDerArt('lernrate');
    const verhalten = a.lernraten.map((r) => bewerteLernrate(a, r).verhalten);
    expect(verhalten).toEqual(['zu-langsam', 'zu-langsam', 'angekommen', 'pendelt', 'waechst']);
    // Jeder Schritt verkürzt den Abstand auf 1 − 2 · 0,3 = zwei Fünftel, wie im Fazit.
    expect(1 - 2 * a.loesung.lernrate).toBeCloseTo(0.4, 10);
    expect(a.fazit).toContain('zwei Fünftel');
  });

  it('Kurve: Grad 2 gewinnt klar in der Validierung, Grad 8 lernt auswendig', () => {
    const a = aufgabeDerArt('kurve');
    const messungen = a.grade.map((g) => messeKurve(a, g));
    expect(besterGrad(a)).toBe(2);
    const zwei = messungen.find((m) => m.grad === 2)!;
    for (const m of messungen.filter((x) => x.grad !== 2)) {
      expect(m.validierung - zwei.validierung).toBeGreaterThan(1);
    }
    // Der Trainingsfehler sinkt mit jedem Grad; nach ihm zu wählen führt zu Grad 8.
    for (let i = 1; i < messungen.length; i++) {
      expect(messungen[i]!.training).toBeLessThanOrEqual(messungen[i - 1]!.training + 1e-9);
    }
    const acht = messungen.at(-1)!;
    expect(acht.training).toBeLessThan(1);
    expect(acht.validierung).toBeGreaterThan(10 * zwei.validierung);
    // Die Testdaten bestätigen die Wahl: kaum anders als die Validierung.
    expect(Math.abs(zwei.test - zwei.validierung)).toBeLessThan(1);
    expect(bewerteKurve(a, 8).erklaerung).toContain('Überanpassung');
    expect(bewerteKurve(a, 1).erklaerung).toContain('Unteranpassung');
    // Die Testzahl steht nur im Urteil der richtigen Wahl.
    expect(bewerteKurve(a, 2).erklaerung).toContain('Testdaten');
    expect(bewerteKurve(a, 5).erklaerung).not.toContain('Testdaten');
  });

  it('Schwelle: 0,3 kostet am wenigsten, 0,7 ist am genauesten', () => {
    const a = aufgabeDerArt('schwelle');
    expect(a.faelle).toHaveLength(40);
    expect(a.faelle.filter((f) => f.positiv)).toHaveLength(8);
    expect(guenstigsteSchwelle(a)).toBe(0.3);
    expect(genauesteSchwelle(a)).toBe(0.7);
    const kosten = a.schwellen.map((s) => messeSchwelle(a, s).kosten);
    expect(kosten).toEqual([520, 580, 460, 580, 720, 880, 840, 1220]);
    expect(messeSchwelle(a, 0.3).matrix).toEqual({
      gefunden: 7,
      fehlalarm: 13,
      uebersehen: 1,
      durchgelassen: 19,
    });
    expect(bewerteSchwelle(a, 0.5).geloest).toBe(false);
    expect(a.fazit).toContain('0,3');
    expect(a.fazit).toContain('0,7');
  });

  it('Daten: nur geprüfte Nachtfotos bringen beide Schichten unter die Grenze', () => {
    const a = aufgabeDerArt('daten');
    const loesend = a.optionen.filter((o) => bewerteDaten(a, o.id)?.geloest).map((o) => o.id);
    expect(loesend).toEqual(['nacht-geprueft']);
    // Mehr Tagfotos senken den Gesamtwert unter die Grenze, die Nachtschicht bleibt darüber.
    const mehrTag = bewerteDaten(a, 'mehr-tag')!;
    expect(mehrTag.messung.gesamt).toBeLessThan(a.hoechstfehler);
    expect(mehrTag.erklaerung).toContain('verdeckt');
    // Die Werte der Lektion: tagsüber 4, nachts 21, danach nachts 6 Prozent.
    expect(a.optionen.find((o) => o.id === 'wie-bisher')?.fehler).toEqual({
      tag: 0.04,
      nacht: 0.21,
    });
    expect(a.optionen.find((o) => o.id === 'nacht-geprueft')?.fehler).toEqual({
      tag: 0.04,
      nacht: 0.06,
    });
  });
});
