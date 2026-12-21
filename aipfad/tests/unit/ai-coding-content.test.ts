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
 * Stufe 13: Stellung im Kurs und im Pfad, keine Werkzeug- und Paketnamen,
 * keine Rechtsaussagen, die Studienzahlen wie in der Quelle, lösbare Aufgaben,
 * nachgerechnete Zahlen und das Code-Labor, das nur aus Daten für die Technik
 * des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'code-auftrag',
  'projektkontext',
  'vorschlag-pruefen',
  'erfundene-pakete',
  'test-als-abnahme',
  'gruener-test-taeuscht',
  'kleine-ki-schritte',
  'verantwortung-fuer-ki-code',
  'geheimnisse-draussen',
  'nutzen-messen',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ai-coding');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'code-labor');
const aufgabe = (slug: string): string => {
  const gefunden = aufgaben.find((a) => a.slug === slug);
  if (!gefunden) throw new Error(`Aufgabe fehlt: ${slug}`);
  return JSON.stringify(gefunden);
};

describe('Modul „AI-Coding“', () => {
  it('ist veröffentlicht und steht am Ende des Kurses', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge.at(-1)).toBe('ai-coding');
    expect(reihenfolge.at(-2)).toBe('enterprise-ai');
  });

  it('baut auf Git und GitHub auf und gehört nur zum Pfad für Entwickler:innen', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual(['git-zusammenarbeit']);
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of LERNZIELE) {
      expect(pfadModulSlugs(ziel, alle).includes('ai-coding'), ziel).toBe(ziel === 'DEVELOPER');
    }
    // Das Modul steht für sich und braucht kein Wissen über Agenten, MCP oder RAG.
    expect(JSON.stringify([modul, lab])).not.toMatch(/\bMCP\b|\bAgent|\bRAG\b|Tool Calling/);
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

  it('nennt weder Anbieter noch Modelle noch Programmierwerkzeuge', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama|langchain|langgraph|crewai|autogen|copilot|cursor|codex|tabnine|windsurf|codeium|replit/i,
    );
  });

  it('nennt keine Paketverwaltung und keinen Befehl, mit dem sich ein Paket installieren ließe', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(/\b(npm|npx|pip|yarn|pnpm|cargo|gem)\b/i);
  });

  it('macht keine Rechtsaussagen, auch nicht zu Lizenzen', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /\bArt\. \d|DSGVO|Urheberrecht|Lizenz|KI-Verordnung/,
    );
  });

  it('gibt die Studie mit Jahr, Größe und den Zahlen der Quelle wieder', () => {
    const studie = aufgabe('aic-gefuehlt-schneller');
    expect(studie).toContain('In einer Studie von 2025 lösten 16 erfahrene Entwickler:innen');
    expect(studie).toContain('24 Prozent weniger Zeit');
    expect(studie).toContain('Hinterher schätzten sie 20 Prozent weniger.');
    expect(studie).toContain('Gemessen brauchten sie mit KI 19 Prozent länger.');
    // Die Studie trägt keine allgemeine Aussage; die falsche Folgerung wird zurückgewiesen.
    expect(studie).toContain('Das gibt die Studie nicht her.');
  });

  it('sortiert Uhrzeiten als Text so, wie die Lektion es behauptet', () => {
    expect(['9:00', '10:00'].sort((a, b) => a.localeCompare(b))).toEqual(['10:00', '9:00']);
    expect(aufgabe('aic-uhrzeiten-als-text')).toContain(
      'Erst 10:00, dann 9:00, weil Text Zeichen für Zeichen verglichen wird.',
    );
  });

  it.each([
    // Zuschlag ab 5 Kilogramm, gewogen in ganzen Kilogramm.
    ['aic-grenzfaelle-festlegen', [5 - 1, 5]],
    // Vorher 6 Tage und 8 Fehler, jetzt 5 Tage und 12 Fehler.
    ['aic-vorher-nachher', [6 - 5, ((12 - 8) / 8) * 100]],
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

describe('Code-Labor', () => {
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

  it('lässt auch die zu enge oder zu strenge Wahl scheitern', () => {
    const zuStreng: Record<string, Record<string, string>[]> = {
      'auftrag-geben': [{ auftrag: 'zeile' }, { kontext: 'alles' }, { grenze: 'verbot' }],
      'vorschlag-pruefen': [{ uebernahme: 'freigabe' }, { paket: 'nie' }],
      'tests-als-abnahme': [{ tests: 'jede' }, { rot: 'nie' }],
      'im-team-ausliefern': [{ umfang: 'zehn' }, { geheimnisse: 'verbot' }],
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

  it('rechnet den Mengenrabatt und die Zeitverschiebung richtig', () => {
    // Zehn Scheren zu je 8 Euro, ab 10 Stück 5 Prozent Rabatt.
    expect(10 * 8).toBe(80);
    expect(10 * 8 * 0.95).toBe(76);
    expect(finde('tests-als-abnahme', 'zehn', /korrigiere die Grenze/)).toContain('76 Euro');
    expect(finde('tests-als-abnahme', 'zehn', /Erwartet für 10 Stück/)).toContain('80 Euro');
    // Als Weltzeit gespeichert, im Winter eine Stunde dazu: 23.30 Uhr wird 0.30 Uhr am Folgetag.
    expect(finde('auftrag-geben', 'ursache', /Weltzeit/)).toContain('im Winter eine Stunde');
    // Eine Stunde abziehen hilft im Winter, im Sommer (zwei Stunden) bleibt eine zu viel.
    expect(finde('auftrag-geben', 'nebenwirkung', /Im Sommer/)).toContain('eine Stunde zu spät');
  });

  it('zeigt beim gemessenen Nutzen Gewinn und Preis mit stimmigen Zahlen', () => {
    const messung = finde('im-team-ausliefern', 'nutzen', /vorher und nachher/);
    expect(messung).toContain('vorher 5 Tage, jetzt 4');
    expect(messung).toContain('vorher 6, jetzt 9 im Monat');
    expect(messung).toContain('vorher 20, jetzt 28 Stunden');
    expect(messung).toContain('Schneller fertig, aber mehr Fehler und mehr Durchsicht.');
  });
});
