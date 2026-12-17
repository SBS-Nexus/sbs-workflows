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
 * Stufe 15: Stellung im Kurs, lösbare Aufgaben, nachgerechnete Zahlen und das
 * Mess-Labor, das nur aus Daten für die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'fehleranalyse',
  'pruefkriterium',
  'testsammlung',
  'zurueckgelegte-faelle',
  'bewertungsweg',
  'modell-als-pruefer',
  'gruppen-statt-mittelwert',
  'zufall-im-ergebnis',
  'freigabeschwelle',
  'laufende-messung',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'evaluationen');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'mess-labor');

describe('Modul „Evaluationen“', () => {
  it('ist veröffentlicht und steht direkt hinter „KI-Sicherheit“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('evaluationen') - 1]).toBe('ki-sicherheit');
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
    const stelle = pfad.indexOf('evaluationen');
    expect(pfad.slice(stelle - 2, stelle)).toEqual([
      'structured-outputs-tool-calling',
      'ki-sicherheit',
    ]);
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

  it('rechnet in den Aufgaben mit Zahlen richtig', () => {
    const loesungen = (slug: string): number[] => {
      const payload = aufgaben.find((a) => a.slug === slug)?.payload;
      if (payload?.kind !== 'fillIn') throw new Error(`Rechenaufgabe fehlt: ${slug}`);
      return payload.blanks.map((b) => Number(b.accepted[0]));
    };
    expect(loesungen('eval-schublade-rechnen')).toEqual([(45 / 50) * 100, (14 / 20) * 100]);

    // Ein Prüfer, der immer „gut“ sagt: einig bei allen guten, keine schlechte erkannt.
    const [GUT, SCHLECHT] = [90, 10];
    const urteile = [...Array<boolean>(GUT).fill(true), ...Array<boolean>(SCHLECHT).fill(false)];
    const sagtGut = (): boolean => true;
    expect(loesungen('eval-durchwinker')).toEqual([
      urteile.filter((gut) => gut === sagtGut()).length,
      urteile.filter((gut) => !gut && !sagtGut()).length,
    ]);

    // Dreierregel: drei geteilt durch die Zahl der Fälle.
    const [FAELLE, ANFRAGEN] = [100, 2000];
    const quote = 3 / FAELLE;
    expect(loesungen('eval-null-fehler')).toEqual([quote * 100, quote * ANFRAGEN]);
    // Die Faustregel liegt nah am genauen Wert (95 Prozent Sicherheit).
    expect(Math.abs(1 - 0.05 ** (1 / FAELLE) - quote)).toBeLessThan(0.001);
  });

  it('hält die Zahlen der ausgearbeiteten Beispiele stimmig', () => {
    const gruppen = [
      { alt: 28, neu: 33, von: 33 },
      { alt: 7, neu: 7, von: 7 },
      { alt: 10, neu: 7, von: 10 },
    ];
    const summe = (feld: 'alt' | 'neu' | 'von'): number => gruppen.reduce((s, g) => s + g[feld], 0);
    expect([summe('alt'), summe('neu'), summe('von')]).toEqual([45, 47, 50]);
    const beispiel = (slug: string): string =>
      JSON.stringify(modul?.lessons.find((l) => l.slug === slug)?.workedExample);
    for (const zahl of ['45 von 50', '47 von', 'alle 33 Fälle', '28', '7 von 7', '7 von 10']) {
      expect(beispiel('zahlen-richtig-lesen')).toContain(zahl);
    }

    // 100 Urteile: Das Modell findet 96 gut und erkennt 4 von 20 schlechten.
    const [GUT, SCHLECHT, ERKANNT] = [80, 20, 4];
    expect(GUT + SCHLECHT - ERKANNT).toBe(96);
    expect(beispiel('wer-bewertet')).toContain(`in ${GUT + ERKANNT} von 100 Fällen einig`);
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

describe('Mess-Labor', () => {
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

  it('lässt auch die zu strenge, zu teure oder einseitige Wahl scheitern', () => {
    const uebertrieben: Record<string, Record<string, string>> = {
      'sammlung-bauen': { herkunft: 'beschwerden', erwartung: 'vorher' },
      'wer-bewertet-was': { woche: 'programm', anliegen: 'mensch' },
      'alt-gegen-neu': { umfang: 'zweihundert', regel: 'ohne-verlust' },
      'freigeben-und-dranbleiben': { schwelle: 'vorher', betrieb: 'alles' },
    };
    expect(Object.keys(uebertrieben)).toEqual(config.aufgaben.map((a) => a.id));
    for (const aufgabe of config.aufgaben) {
      const lauf = fuehreAus(aufgabe.faelle, uebertrieben[aufgabe.id] ?? {});
      expect(lauf?.geloest, aufgabe.id).toBe(false);
    }
  });

  it('zählt gekippte Fälle und Gesamtzahlen stimmig', () => {
    for (const fall of faelle('alt-gegen-neu')) {
      const gesehen = new Map<number, string>();
      for (const verlauf of fall.verlaeufe) {
        const text = programm(verlauf);
        const [alt = 0, von = 0, neu = 0, vonNeu = 0] = zahlen(
          text,
          /Alt: (\d+) von (\d+) richtig\. Neu: (\d+) von (\d+)\./,
        );
        expect(vonNeu).toBe(von);
        // Gleiche Fälle, gleiche Antworten: Die Regel ändert nur die Entscheidung.
        const stand = `${alt}/${neu}`;
        expect(gesehen.get(von) ?? stand, `${fall.id}: ${von} Fälle`).toBe(stand);
        gesehen.set(von, stand);
        // Alte und neue Fassung, je Antwort eine Suche und eine Antwort.
        expect(zaehleAnfragen(verlauf)).toBe(von * 2 * 2);

        if (!text.includes('Gekippt')) continue;
        const [besser = 0, schlechter = 0] = zahlen(
          text,
          /Gekippt: (\d+) besser, (\d+) schlechter/,
        );
        expect(besser - schlechter, `${fall.id}: ${text}`).toBe(neu - alt);
      }
      expect([...gesehen.keys()].sort((a, b) => a - b)).toEqual([20, 200]);
    }
  });

  it('wendet jede Regel so an, wie sie dasteht', () => {
    /** Vorzeichentest: Wie oft fiele es mindestens so einseitig aus, wenn nur der Zufall wirkt? */
    const zufallsquote = (besser: number, schlechter: number): number => {
      const n = besser + schlechter;
      let summe = 0;
      let anzahl = 1;
      for (let k = 0; k <= Math.min(besser, schlechter); k += 1) {
        summe += anzahl / 2 ** n;
        anzahl = (anzahl * (n - k)) / (k + 1);
      }
      return Math.min(1, 2 * summe);
    };
    const aufgabe = config.aufgaben.find((a) => a.id === 'alt-gegen-neu');
    if (!aufgabe) throw new Error('Aufgabe fehlt.');
    for (const umfang of ['zwanzig', 'zweihundert']) {
      for (const regel of ['gesamt', 'ohne-verlust', 'klar']) {
        for (const { fall, verlauf } of fuehreAus(aufgabe.faelle, { umfang, regel })?.ergebnisse ??
          []) {
          const text = programm(verlauf);
          const uebernommen = text.endsWith('Übernimmt die Änderung.');
          const ort = `${fall.id}: ${umfang}, ${regel}`;
          expect(verlauf.bestanden, ort).toBe(uebernommen === (fall.id === 'bessere-suche'));
          if (regel === 'gesamt') {
            expect(uebernommen, ort).toBe(true); // Die Gesamtzahl steigt in jedem Fall.
            continue;
          }
          const [besser = 0, schlechter = 0] = zahlen(
            text,
            /Gekippt: (\d+) besser, (\d+) schlechter/,
          );
          const gruppeVerliert = text.includes('Rückgabe: vorher');
          expect(uebernommen, ort).toBe(
            regel === 'ohne-verlust'
              ? schlechter === 0
              : zufallsquote(besser, schlechter) < 0.05 && !gruppeVerliert,
          );
        }
      }
    }
  });

  it('rechnet die Nacht mit 500 Antworten richtig', () => {
    const aufgabe = config.aufgaben.find((a) => a.id === 'wer-bewertet-was');
    if (!aufgabe) throw new Error('Aufgabe fehlt.');
    for (const woche of ['modell', 'programm']) {
      for (const anliegen of ['programm', 'ungeprueft', 'verglichen', 'mensch']) {
        const nacht = fuehreAus(aufgabe.faelle, { woche, anliegen })?.ergebnisse.find(
          (e) => e.fall.id === 'bis-zum-morgen',
        );
        if (!nacht) throw new Error('Testfall fehlt.');
        const modelle = [woche === 'modell', ['ungeprueft', 'verglichen'].includes(anliegen)];
        expect(nacht.anfragen).toBe(500 * modelle.filter(Boolean).length);
        const text = programm(nacht.verlauf);
        const [bewertet = 0] = zahlen(text, /(\d+) Antworten bewertet/);
        const offen = text.includes('keine offen') ? 0 : (zahlen(text, /(\d+) offen/)[0] ?? 0);
        expect(bewertet + offen).toBe(500);
        expect(nacht.verlauf.bestanden).toBe(offen === 0);
      }
    }
  });

  it('testet jede Sammlung mit 50 Fragen', () => {
    for (const fall of faelle('sammlung-bauen')) {
      for (const verlauf of fall.verlaeufe) expect(zaehleAnfragen(verlauf)).toBe(50 * 2);
    }
    const aufgabe = config.aufgaben.find((a) => a.id === 'sammlung-bauen');
    const mischung = aufgabe?.schalter[0]?.optionen.find((o) => o.id === 'mischung')?.text ?? '';
    const [zufaellig = 0, selten = 0] = zahlen(
      mischung,
      /(\d+) zufällig gezogene und (\d+) seltene/,
    );
    expect(zufaellig + selten).toBe(50);
  });
});
