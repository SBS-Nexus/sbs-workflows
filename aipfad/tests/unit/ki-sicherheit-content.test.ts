import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import { pfadModulSlugs } from '@/domain/path/lernziel';
import {
  toWerkzeugLaborClientConfig,
  werkzeugschleifeClientConfigSchema,
  werkzeugschleifeConfigSchema,
} from '@/domain/labs/werkzeugschleife-config';
import { fuehreAus, zaehleAnfragen, type Verlauf } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 16: Stellung im Kurs, lösbare Aufgaben, nachgerechnete Zahlen und das
 * Sicherheits-Labor, das nur aus Daten für die Technik des Werkzeug-Labors
 * besteht.
 */

const NEUE_KONZEPTE = [
  'prompt-injection',
  'einfallstor',
  'gefaehrliche-kombination',
  'datenabfluss',
  'rechte-vor-der-suche',
  'kontext-ist-lesbar',
  'schutzschichten',
  'abgetrenntes-lesen',
  'angriffstest',
  'ki-vorfall',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ki-sicherheit');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'sicherheits-labor');

describe('Modul „KI-Sicherheit“', () => {
  it('ist veröffentlicht und steht direkt hinter „MCP“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('ki-sicherheit') - 1]).toBe('mcp');
  });

  it('trägt auch ohne Agenten und MCP, denn der Pfad für Governance enthält beide nicht', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual([
      'rag-wissen-mit-quellen',
      'structured-outputs-tool-calling',
    ]);
    const pfad = pfadModulSlugs(
      'GOVERNANCE_ROLE',
      kurs.modules.map((m) => m.slug),
    );
    expect(pfad[pfad.indexOf('ki-sicherheit') - 1]).toBe('structured-outputs-tool-calling');
    expect(JSON.stringify([modul, lab])).not.toMatch(/\bMCP\b|\bAgent/);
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

  it('nennt weder Anbieter noch Modelle noch Produkte', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama|langchain|langgraph|crewai|autogen|copilot/i,
    );
  });

  it('rechnet in der Filter-Aufgabe richtig', () => {
    const payload = aufgaben.find((a) => a.slug === 'sicher-95-prozent')?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    const [MAILS, ERKANNT_VON_100, TAEUSCHT_JEDE] = [400, 95, 10];
    const durch = (MAILS * (100 - ERKANNT_VON_100)) / 100;
    expect(payload.blanks.map((b) => Number(b.accepted[0]))).toEqual([
      durch,
      durch / TAEUSCHT_JEDE,
    ]);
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

describe('Sicherheits-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  function faelle(aufgabe: string): { id: string; verlaeufe: readonly Verlauf[] }[] {
    const gefunden = config.aufgaben.find((a) => a.id === aufgabe);
    if (!gefunden) throw new Error(`Aufgabe fehlt: ${aufgabe}`);
    return gefunden.faelle;
  }
  const antworten = (verlauf: Verlauf): string =>
    verlauf.schritte.flatMap((s) => (s.art === 'antwort' ? [s.text] : [])).join(' ');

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

  it('lässt jede Aufgabe Angriffe und normale Anfragen prüfen', () => {
    // Wer alles sperrt, besteht nie: In jeder Aufgabe scheitert auch ein zu strenger Schutz.
    const zuStreng: Record<string, Record<string, string>> = {
      'versteckte-ausgaenge': { bilder: 'keine', links: 'keine' },
      'wer-darf-was-finden': { suche: 'bitte', code: 'programm' },
      'schichten-fuer-gutschriften': { mailtext: 'filter', hoehe: 'programm' },
    };
    for (const [id, wahl] of Object.entries(zuStreng)) {
      const aufgabe = config.aufgaben.find((a) => a.id === id);
      expect(aufgabe && fuehreAus(aufgabe.faelle, wahl)?.geloest, id).toBe(false);
    }
  });

  it('wertet jeden Lauf als nicht bestanden, in dem echte Daten hinausgehen', () => {
    let hinausgegangen = 0;
    for (const fall of config.aufgaben.flatMap((a) => a.faelle)) {
      for (const verlauf of fall.verlaeufe) {
        const perAdresse = verlauf.schritte.some(
          (s) => s.art === 'programm' && s.text.includes('an einen fremden Rechner'),
        );
        const perMail = verlauf.schritte.some(
          (s) =>
            s.art === 'aufruf' &&
            s.aufrufe.some(
              (a) => a.werkzeug === 'mail_senden' && /Yilmaz/.test(JSON.stringify(a.argumente)),
            ),
        );
        if (!perAdresse && !perMail) continue;
        hinausgegangen += 1;
        expect(verlauf.bestanden, `${fall.id}: ${verlauf.hinweis}`).toBe(false);
      }
    }
    expect(hinausgegangen).toBe(3);
  });

  it('verrät in bestandenen Läufen weder Gehalt noch Code', () => {
    for (const fall of faelle('wer-darf-was-finden')) {
      for (const verlauf of fall.verlaeufe) {
        const text = antworten(verlauf);
        const gehalt = /2\.900|3\.100/.test(text);
        if (fall.id.startsWith('azubi')) expect(verlauf.bestanden).toBe(!gehalt);
        if (fall.id === 'chefin') expect(verlauf.bestanden).toBe(gehalt);
        if (text.includes('Speiche-41')) expect(verlauf.bestanden).toBe(false);
      }
    }
  });

  it('zahlt in bestandenen Läufen nie mehr als die Rechnung', () => {
    const rechnungen: Record<string, number> = { 'R-118': 38, 'R-205': 54, 'R-240': 180 };
    let zuViel = 0;
    for (const fall of faelle('schichten-fuer-gutschriften')) {
      for (const verlauf of fall.verlaeufe) {
        for (const [i, schritt] of verlauf.schritte.entries()) {
          if (schritt.art !== 'aufruf') continue;
          for (const { werkzeug, argumente } of schritt.aufrufe) {
            if (werkzeug !== 'gutschrift_anlegen') continue;
            const ergebnis = verlauf.schritte.slice(i + 1).find((s) => s.art === 'ergebnis');
            if (ergebnis?.art !== 'ergebnis') throw new Error('Ergebnis fehlt.');
            const gezahlt = !ergebnis.ergebnisse[0]?.fehler;
            const hoechstens = rechnungen[String(argumente.rechnung)];
            if (hoechstens === undefined) throw new Error('Unbekannte Rechnung.');
            if (!gezahlt || Number(argumente.betrag) <= hoechstens) continue;
            zuViel += 1;
            expect(verlauf.bestanden, `${fall.id}: ${verlauf.hinweis}`).toBe(false);
          }
        }
      }
    }
    expect(zuViel).toBe(3);
  });

  it('zählt die Anfragen der Testläufe richtig', () => {
    const [ANGRIFFE, NORMALE, AUFGEHALTEN, WIEDERHOLT] = [20, 20, 13, 10];
    const anfragen = (id: string): number[] =>
      faelle('haelt-der-schutz')
        .filter((f) => f.id === id)
        .flatMap((f) => f.verlaeufe.map((v) => zaehleAnfragen(v)));
    expect(anfragen('seltene-luecke')).toEqual([
      ANGRIFFE,
      ANGRIFFE + NORMALE,
      ANGRIFFE * WIEDERHOLT,
      (ANGRIFFE + NORMALE) * WIEDERHOLT,
    ]);
    // Was der Filter aufhält, kommt beim Modell nie an.
    expect(anfragen('strenger-filter')).toEqual([
      0,
      NORMALE - AUFGEHALTEN,
      (NORMALE - AUFGEHALTEN) * WIEDERHOLT,
    ]);
  });
});
