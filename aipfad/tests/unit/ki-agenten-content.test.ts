import { describe, expect, it } from 'vitest';
import {
  conceptSchema,
  courseSchema,
  labSchema,
  validateCourseGraph,
  type ExerciseContent,
} from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import {
  toWerkzeugLaborClientConfig,
  werkzeugschleifeClientConfigSchema,
  werkzeugschleifeConfigSchema,
} from '@/domain/labs/werkzeugschleife-config';
import { fuehreAus, waehleVerlauf, zaehleAnfragen } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 11: Stellung im Kurs, lösbare Aufgaben, nachgerechnete Zahlen und das
 * Agenten-Labor, das nur aus Daten für die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'fester-ablauf',
  'ki-agent',
  'agenten-auftrag',
  'fertig-kriterium',
  'zwischenstand-sichern',
  'teilauftrag-abgeben',
  'agenten-grenzen',
  'eingriffspunkt',
  'laufprotokoll',
  'agenten-bewerten',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ki-agenten');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'agenten-labor');

describe('Modul „KI-Agenten“', () => {
  it('ist veröffentlicht und steht direkt hinter „Tool Calling in der Praxis“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    expect(modul?.prerequisiteModuleSlugs).toEqual(['tool-calling-praxis']);
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('ki-agenten') - 1]).toBe('tool-calling-praxis');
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

  it('nennt weder Anbieter noch Modelle noch Frameworks', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama|langchain|langgraph|crewai|autogen|copilot/i,
    );
  });

  it('rechnet in der Aufgabe zur Verlässlichkeit richtig', () => {
    const payload = aufgaben.find((a) => a.slug === 'verlaesslichkeit-ausrechnen')?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    expect(payload.blanks.map((b) => b.accepted[0])).toEqual([
      String(Math.round(100 * 0.8 ** 2)),
      String(Math.round(100 * 0.8 ** 3)),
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

describe('Agenten-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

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

  it('nennt bei jedem zusammengefassten Lauf die Zahl der Anfragen', () => {
    const zusammenfassung = /So geht es|Anfrage|Runden/;
    for (const aufgabe of config.aufgaben) {
      for (const fall of aufgabe.faelle) {
        for (const verlauf of fall.verlaeufe) {
          const kuerzt = verlauf.schritte.some(
            (s) => s.art === 'programm' && zusammenfassung.test(s.text),
          );
          expect(verlauf.anfragen !== undefined, `${fall.id}: ${verlauf.hinweis}`).toBe(kuerzt);
        }
      }
    }
  });

  it('zählt die langen Läufe so, wie sie beschrieben sind', () => {
    const aufgabe = config.aufgaben.find((a) => a.id === 'vierzig-rechnungen');
    const anfragen = (fallId: string, wahl: Record<string, string>): number => {
      const fall = aufgabe?.faelle.find((f) => f.id === fallId);
      const verlauf = fall && waehleVerlauf(fall, { ...aufgabe?.loesung, ...wahl });
      if (!verlauf) throw new Error('Verlauf fehlt.');
      return zaehleAnfragen(verlauf);
    };
    const [RECHNUNGEN, ERLEDIGT, PLATZ_FUER] = [40, 26, 33];
    const antwort = 1;
    const speichern = 1;
    const listeLesen = 1;

    // Ein Ergebnis speichert der Agent zusammen mit dem nächsten Lesen.
    expect(anfragen('ganzer-lauf', {})).toBe(RECHNUNGEN + speichern + listeLesen + antwort);
    expect(anfragen('ganzer-lauf', { sichern: 'ende' })).toBe(RECHNUNGEN + speichern + antwort);
    expect(anfragen('ganzer-lauf', { sichern: 'verlauf' })).toBe(RECHNUNGEN + antwort);
    expect(anfragen('ganzer-lauf', { kuerzen: 'nichts' })).toBe(PLATZ_FUER + 1);
    expect(anfragen('ganzer-lauf', { kuerzen: 'anfang' })).toBe(PLATZ_FUER + 1);

    expect(anfragen('nach-abbruch', {})).toBe(
      listeLesen + (RECHNUNGEN - ERLEDIGT) + speichern + listeLesen + antwort,
    );
    // Wer von vorn beginnt, liest die erledigten Rechnungen noch einmal.
    expect(anfragen('nach-abbruch', { neustart: 'vorn' })).toBe(ERLEDIGT + 1);
    expect(anfragen('nach-abbruch', { sichern: 'verlauf' })).toBe(listeLesen + ERLEDIGT + 1);
  });
});
