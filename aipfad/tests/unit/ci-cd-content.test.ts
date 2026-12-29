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
  toWerkzeugLaborClientConfig,
  werkzeugschleifeClientConfigSchema,
  werkzeugschleifeConfigSchema,
} from '@/domain/labs/werkzeugschleife-config';
import { fuehreAus, type Verlauf } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 14: Stellung im Kurs und im Pfad, keine Werkzeug-, Plattform- und
 * Paketnamen, keine Rechtsaussagen, die Befragung wie in der Quelle, lösbare
 * Aufgaben, nachgerechnete Zahlen und das Pipeline-Labor, das nur aus Daten für
 * die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'pipeline-stufen',
  'pipeline-als-code',
  'roter-hauptzweig',
  'wackeliger-test',
  'abhaengigkeiten-festschreiben',
  'ki-aenderung-pruefen',
  'pipeline-rechte',
  'einmal-bauen',
  'schrittweise-ausliefern',
  'lieferkennzahlen',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ci-cd');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'pipeline-labor');
const text = JSON.stringify([modul, lab]);
const aufgabe = (slug: string): string => {
  const gefunden = aufgaben.find((a) => a.slug === slug);
  if (!gefunden) throw new Error(`Aufgabe fehlt: ${slug}`);
  return JSON.stringify(gefunden);
};

describe('Modul „CI/CD“', () => {
  it('ist veröffentlicht und steht direkt hinter „AI-Coding“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    // Relativ statt fester Platz: Spätere Module dürfen dahinter stehen.
    expect(reihenfolge.indexOf('ci-cd')).toBe(reihenfolge.indexOf('ai-coding') + 1);
  });

  it('baut auf der Zusammenarbeit mit Git auf und gehört nur zum Pfad für Entwickler:innen', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual(['git-zusammenarbeit']);
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of LERNZIELE) {
      expect(pfadModulSlugs(ziel, alle).includes('ci-cd'), ziel).toBe(ziel === 'DEVELOPER');
    }
    // Das Modul steht für sich und braucht kein Wissen über Agenten, MCP oder RAG.
    expect(text).not.toMatch(/\bMCP\b|\bAgent|\bRAG\b|Tool Calling/);
  });

  it('führt die zehn neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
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
    for (const lektion of modul?.lessons ?? []) {
      expect(lektion.exercises).toHaveLength(4);
      expect(new Set(lektion.exercises.map((e) => e.payload.kind)).size).toBeGreaterThanOrEqual(3);
      expect(Math.max(...lektion.exercises.map((e) => e.scaffoldLevel))).toBeGreaterThanOrEqual(5);
    }
  });

  it('nennt weder Plattformen noch Anbieter noch Modelle noch Programmierwerkzeuge', () => {
    expect(text).not.toMatch(
      /\b(github|gitlab|jenkins|bitbucket|azure|aws|docker|kubernetes|terraform|circleci|travis)\b/i,
    );
    expect(text).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama|langchain|copilot|cursor|codex|tabnine|windsurf|codeium|replit/i,
    );
  });

  it('nennt keine Paketverwaltung und keinen Befehl, mit dem sich ein Paket installieren ließe', () => {
    expect(text).not.toMatch(/\b(npm|npx|pip|yarn|pnpm|cargo|gem)\b/i);
  });

  it('macht keine Rechtsaussagen', () => {
    expect(text).not.toMatch(/\bArt\. \d|DSGVO|Urheberrecht|Lizenz|KI-Verordnung|NIS-?2|CRA\b/);
  });

  it('gibt die Befragung mit Jahr und Größe und ohne Übertreibung wieder', () => {
    const befragung = aufgabe('cicd-schneller-aber');
    expect(befragung).toContain('Eine große Befragung von 2025 mit fast 5.000 Fachleuten');
    expect(befragung).toContain(
      'Mehr KI-Einsatz ging mit mehr Tempo einher, aber auch mit weniger stabilen Auslieferungen.',
    );
    // Ein Zusammenhang, keine Ursache: Die Lektion sagt nicht, dass KI Auslieferungen kaputt macht.
    expect(befragung).not.toMatch(/verursacht|führt zu|macht .* kaputt/);
  });

  it('rechnet die Pipeline der Bäckerei richtig', () => {
    // 50 Minuten = 40 Browser + 7 Datenbank + 3 schnell; Browser auf vier Rechnern.
    expect(40 + 7 + 3).toBe(50);
    expect(40 / 4).toBe(10);
    expect(3 + 7 + 40 / 4).toBe(20);
    expect(text).toContain('jetzt in 10 statt 40 Minuten');
    expect(text).toContain('Die ganze Pipeline braucht 20 statt 50 Minuten.');
  });

  it('rechnet Testsammlung und Schwelle der Stadtwerke richtig', () => {
    expect(120 - 101).toBe(19);
    expect(114 / 120).toBe(0.95);
    expect(116).toBeGreaterThanOrEqual(114);
    expect(text).toContain('Die Pipeline stoppt und zeigt die 19 falschen Antworten.');
    // Nach dem Modellwechsel fehlen 11 Antworten.
    expect(120 - 109).toBe(11);
    expect(aufgabe('cicd-schwelle-senken')).toContain('Die 11 falschen Antworten ansehen');
  });

  it('rechnet das schrittweise Ausliefern und die Kennzahlen richtig', () => {
    // 20 Prozent Fehler bei 5 Prozent der Anfragen.
    expect(Math.round(0.05 * 0.2 * 1000) / 10).toBe(1);
    expect(text).toContain('scheiterte durch den Fehler 1 Prozent, nicht 20 Prozent');
    // Vorher 1 von 8, nachher 4 von 14 Auslieferungen fehlgeschlagen.
    expect(Math.round((1 / 8) * 100)).toBe(13);
    expect(Math.round((4 / 14) * 100)).toBe(29);
    expect(aufgabe('cicd-schneller-aber')).toContain('von etwa 13 auf etwa 29 Prozent');
  });

  it.each([
    // 1 von 50 Läufen bei 400 Läufen, je 10 Minuten Nachsehen.
    ['cicd-was-wackeln-kostet', [400 / 50, (400 / 50) * 10]],
    // 30 Prozent Fehler bei 10 Prozent der Anfragen, sonst bei allen.
    ['cicd-anteil-rechnen', [(10 * 30) / 100, 30]],
  ])('%s: rechnet richtig', (slug, erwartet) => {
    const payload = aufgaben.find((a) => a.slug === slug)?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    expect(payload.blanks.map((b) => Number(b.accepted[0]))).toEqual(erwartet);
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

describe('Pipeline-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  const finde = (aufgabe: string, fall: string, muster: RegExp): string => {
    const gefunden = config.aufgaben.find((a) => a.id === aufgabe);
    const texte = (gefunden?.faelle ?? [])
      .filter((f) => f.id === fall)
      .flatMap((f): readonly Verlauf[] => f.verlaeufe)
      .map((v) => `${v.hinweis} ${JSON.stringify(v.schritte)}`);
    const treffer = texte.find((t) => muster.test(t));
    if (!treffer) throw new Error(`Verlauf fehlt: ${fall}`);
    return treffer;
  };

  it('nutzt die vorhandene Lab-Art und ist nur mit neuen Konzepten verknüpft', () => {
    expect(lab?.kind).toBe('TOOL_CALLING');
    expect(config.aufgaben).toHaveLength(4);
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt keine Lösung an den Browser', () => {
    const oeffentlich = werkzeugschleifeClientConfigSchema.parse(
      toWerkzeugLaborClientConfig(lab?.config),
    );
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));
  });

  it('lässt jeden Schalter zählen: Eine falsche Wahl genügt, und die Aufgabe bleibt offen', () => {
    for (const aufgabe of config.aufgaben) {
      expect(fuehreAus(aufgabe.faelle, aufgabe.start)?.geloest, aufgabe.id).toBe(false);
      for (const schalter of aufgabe.schalter) {
        for (const option of schalter.optionen) {
          const wahl = { ...aufgabe.loesung, [schalter.id]: option.id };
          expect(
            fuehreAus(aufgabe.faelle, wahl)?.geloest,
            `${aufgabe.id}: ${schalter.id}=${option.id}`,
          ).toBe(option.id === aufgabe.loesung[schalter.id]);
        }
      }
    }
  });

  it('lässt auch die zu strenge Wahl scheitern', () => {
    const zuStreng: Record<string, Record<string, string>[]> = {
      'pipeline-aufbauen': [{ lasttest: 'jeder-push' }],
      'rot-ernst-nehmen': [{ 'bei-rot': 'stopp' }],
      'pruefungen-einbauen': [
        { pakete: 'keine' },
        { testsammlung: 'wortgleich' },
        { schwelle: 'alle' },
      ],
      'sicher-ausliefern': [{ zugang: 'laptop' }, { ausrollen: 'zwanzig' }],
    };
    expect(Object.keys(zuStreng)).toEqual(config.aufgaben.map((a) => a.id));
    for (const aufgabe of config.aufgaben) {
      for (const wahl of zuStreng[aufgabe.id] ?? []) {
        // Alles andere ist richtig gewählt: Es scheitert wirklich an der Strenge.
        const lauf = fuehreAus(aufgabe.faelle, { ...aufgabe.loesung, ...wahl });
        expect(lauf?.geloest, JSON.stringify(wahl)).toBe(false);
      }
    }
  });

  it('rechnet Testsammlung, Schwelle und Anteile mit stimmigen Zahlen', () => {
    expect(120 - 101).toBe(19);
    expect(finde('pruefungen-einbauen', 'prompt-gekuerzt', /unter der Schwelle/)).toContain(
      '19 Antworten sind falsch',
    );
    expect(finde('pruefungen-einbauen', 'gute-fassung', /über der Schwelle/)).toContain(
      '116 von 120',
    );
    // 5 Prozent der Anfragen, davon 20 Prozent gescheitert: 1 Prozent insgesamt.
    expect(Math.round(0.05 * 0.2 * 1000) / 10).toBe(1);
    expect(finde('sicher-ausliefern', 'fehlerhafte-suche', /von selbst/)).toContain(
      '1 Prozent statt 20',
    );
    expect(finde('sicher-ausliefern', 'reparierte-suche', /dann an 25/)).toContain(
      'an 5, dann an 25, dann an 100 Prozent',
    );
  });

  it('lässt die Schwachstelle nur mit der Stückliste des geprüften Stands beantworten', () => {
    const antwort = finde(
      'sicher-ausliefern',
      'schwachstelle',
      /Version 4\.3\.2\. Die Schwachstelle/,
    );
    // 4.3.2 liegt außerhalb von 4.0 bis 4.2.
    expect(antwort).toContain('Die Schwachstelle betrifft nur 4.0 bis 4.2.');
  });
});
