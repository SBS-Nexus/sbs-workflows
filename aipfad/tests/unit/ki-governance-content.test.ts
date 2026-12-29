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
import { fuehreAus, type Verlauf } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 17: Stellung im Kurs, Rechtsstand, Trennung von Fakt, Auslegung und
 * Empfehlung, lösbare Aufgaben, nachgerechnete Zahlen und das
 * Governance-Labor, das nur aus Daten für die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'fakt-auslegung-empfehlung',
  'ki-verzeichnis',
  'rollenwechsel-zum-anbieter',
  'hochrisiko-einstufung',
  'automatisierte-entscheidung',
  'wirksame-aufsicht',
  'beteiligung-vor-dem-start',
  'hinweis-auf-ki',
  'regeln-je-land',
  'governance-im-betrieb',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'ki-governance');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'governance-labor');

describe('Modul „KI-Governance“', () => {
  it('ist veröffentlicht und steht direkt hinter „Evaluationen“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('ki-governance') - 1]).toBe('evaluationen');
  });

  it('braucht nur „KI verantwortungsvoll einsetzen“ und steht in allen Pfaden für Verantwortliche', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual(['ki-verantwortung']);
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of ['DEVELOPER', 'PRODUCT_ROLE', 'GOVERNANCE_ROLE', 'LEADERSHIP'] as const) {
      expect(pfadModulSlugs(ziel, alle), ziel).toContain('ki-governance');
    }
    expect(pfadModulSlugs('GENERAL', alle)).not.toContain('ki-governance');
    // Diese Begriffe führen Module ein, die in manchen dieser Pfade fehlen.
    expect(JSON.stringify([modul, lab])).not.toMatch(/\bMCP\b|\bAgent|\bRAG\b|Tool Calling/);
  });

  it('nennt in jeder Lektion und im Labor den Rechtsstand und dass es keine Rechtsberatung ist', () => {
    const stand = '17. Dezember 2026';
    expect(modul?.rationale).toContain(`Stand der Rechtslage: ${stand}`);
    expect(modul?.rationale).toContain('keine individuelle Rechtsberatung');
    for (const text of [...(modul?.lessons.map((l) => l.mentalModel) ?? []), lab?.instructions]) {
      expect(text).toContain(`Rechtsstand: ${stand}, keine Rechtsberatung.`);
    }
  });

  it('trennt in jedem ausgearbeiteten Beispiel Fakt, Auslegung und Empfehlung', () => {
    for (const lektion of modul?.lessons ?? []) {
      const schritte = JSON.stringify(lektion.workedExample);
      for (const art of ['Fakt: ', 'Auslegung: ', 'Empfehlung: ']) {
        expect(schritte, `${lektion.slug}: ${art}`).toContain(art);
      }
    }
  });

  it('nennt für Anhang III die Frist nach der Änderung vom Juli 2026, nicht die alte', () => {
    const text = JSON.stringify(modul);
    expect(text).toContain('2. Dezember 2027');
    expect(text).not.toContain('2. August 2026');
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

  it('rechnet die Prüfzeiten richtig', () => {
    const payload = aufgaben.find((a) => a.slug === 'gov-zeit-je-fall')?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    const [STUNDEN, VORSCHLAEGE, MINUTEN_JE_FALL] = [4, 480, 6];
    expect(payload.blanks.map((b) => Number(b.accepted[0]))).toEqual([
      (STUNDEN * 3600) / VORSCHLAEGE,
      (STUNDEN * 60) / MINUTEN_JE_FALL,
    ]);
    const stempel = aufgaben.find((a) => a.slug === 'gov-pruefung-oder-stempel');
    expect(3600 / 300).toBe(12);
    expect(JSON.stringify(stempel)).toContain('Für 300 Fälle ist eine Stunde eingeplant.');
    expect(JSON.stringify(stempel)).toContain('zwölf Sekunden je Fall');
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

describe('Governance-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  function faelle(aufgabe: string): { id: string; verlaeufe: readonly Verlauf[] }[] {
    const gefunden = config.aufgaben.find((a) => a.id === aufgabe);
    if (!gefunden) throw new Error(`Aufgabe fehlt: ${aufgabe}`);
    return gefunden.faelle;
  }
  const programm = (verlauf: Verlauf): string =>
    verlauf.schritte.flatMap((s) => (s.art === 'programm' ? [s.text] : [])).join(' ');
  function zahlen(text: string, muster: RegExp): number[] {
    const treffer = muster.exec(text);
    if (!treffer) throw new Error(`Zahlen fehlen: ${text}`);
    return treffer.slice(1).map(Number);
  }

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

  it('lässt auch die zu strenge oder zu teure Wahl scheitern', () => {
    const uebertrieben: Record<string, Record<string, string>> = {
      'einsatz-einstufen': { grundlage: 'zweck', ausnahme: 'nie' },
      'wirklich-entscheiden': { ablehnung: 'alles', auskunft: 'gruende' },
      'vor-dem-start': { betriebsrat: 'jeder', folgen: 'jeder', chat: 'zuerst' },
      'drei-laender': { regeln: 'gemeinsam', kontrolle: 'alles' },
    };
    expect(Object.keys(uebertrieben)).toEqual(config.aufgaben.map((a) => a.id));
    for (const aufgabe of config.aufgaben) {
      const lauf = fuehreAus(aufgabe.faelle, uebertrieben[aufgabe.id] ?? {});
      expect(lauf?.geloest, aufgabe.id).toBe(false);
    }
  });

  it('liest jeden Antrag gleich: Nur die Regeln entscheiden, nicht das Modell', () => {
    for (const fall of faelle('einsatz-einstufen')) {
      const aufrufe = fall.verlaeufe.map((v) => JSON.stringify(v.schritte[0]));
      expect(new Set(aufrufe).size, fall.id).toBe(1);
      expect(fall.verlaeufe[0]?.schritte[0]?.art).toBe('aufruf');
    }
  });

  it('rechnet die Freigabe am Abend und die Kontrolle im November richtig', () => {
    const abend = faelle('wirklich-entscheiden')
      .flatMap((f) => f.verlaeufe)
      .find((v) => programm(v).includes('in zehn Minuten'));
    if (!abend) throw new Error('Verlauf fehlt.');
    const [ablehnungen = 0] = zahlen(programm(abend), /(\d+) Ablehnungen/);
    expect((10 * 60) / ablehnungen).toBeLessThan(7);
    expect(abend.hinweis).toContain('keine sieben Sekunden');

    const november = faelle('drei-laender').find((f) => f.id === 'weihnachten');
    const stunden: Record<string, string> = { '100': '100 Stunden', '5': 'fünf Stunden' };
    const geprueft: number[] = [];
    for (const verlauf of november?.verlaeufe ?? []) {
      const text = programm(verlauf);
      if (text.includes('null Stunden')) {
        expect(verlauf.bestanden).toBe(true);
        continue;
      }
      const [anzahl = 0, minuten = 0] = zahlen(
        text,
        /(\d+) Bewertungen nachprüfen, je (\d+) Minuten/,
      );
      const dauer = (anzahl * minuten) / 60;
      geprueft.push(dauer);
      expect(text).toContain(stunden[String(dauer)] ?? 'Dauer passt nicht');
      // Erwartet ist weniger als ein Arbeitstag.
      expect(verlauf.bestanden).toBe(dauer < 8);
    }
    expect(geprueft).toEqual([100, 5]);
  });

  it('nennt jedem Land seine eigene Stelle', () => {
    const bregenz = faelle('drei-laender').find((f) => f.id === 'bregenz');
    for (const verlauf of bregenz?.verlaeufe ?? []) {
      const letzter = verlauf.schritte.at(-1);
      const antwort = letzter?.art === 'antwort' ? letzter.text : '';
      expect(verlauf.bestanden).toBe(antwort.includes('RTR'));
    }
  });
});
