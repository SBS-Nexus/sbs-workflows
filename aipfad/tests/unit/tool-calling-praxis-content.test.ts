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
  istWerkzeugschleife,
  toWerkzeugLaborClientConfig,
  werkzeugschleifeClientConfigSchema,
  werkzeugschleifeConfigSchema,
} from '@/domain/labs/werkzeugschleife-config';
import { fuehreAus } from '@/domain/tool-calling/schleife';
import { course } from '@/content/course';
import { concepts as conceptDrafts } from '@/content/concepts';
import { labs as labDrafts } from '@/content/labs';
import { abgabe } from './musterabgabe';

/**
 * Stufe 8, Praxisteil: Stellung im Kurs, lösbare Aufgaben und ein Labor, in dem
 * jede Einstellung einen stimmigen Ablauf zeigt.
 */

const NEUE_KONZEPTE = [
  'antwortschema-vorgeben',
  'werkzeug-beschreibung',
  'werkzeug-parameter',
  'werkzeugschleife',
  'schleifengrenze',
  'mehrere-werkzeugaufrufe',
  'werkzeugfehler-melden',
  'rechte-der-person',
  'bestaetigung-vor-wirkung',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'tool-calling-praxis');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'werkzeug-labor');

describe('Modul „Tool Calling in der Praxis“', () => {
  it('ist veröffentlicht und steht direkt hinter den Offline-Grundlagen', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    const position = reihenfolge.indexOf('tool-calling-praxis');
    expect(reihenfolge[position - 1]).toBe('structured-outputs-tool-calling');
  });

  it('führt die neun neuen Konzepte in der Reihenfolge ihrer Voraussetzungen ein', () => {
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

  it('nennt keinen echten Anbieter und kein echtes Modell', () => {
    expect(JSON.stringify([modul, lab])).not.toMatch(
      /openai|anthropic|claude|gpt-|gemini|mistral|llama/i,
    );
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

describe('Werkzeug-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  it('teilt sich die Lab-Art mit Vertrags-, Agenten-, MCP-, Sicherheits-, Mess-, Governance-, Enterprise-, Code- und Pipeline-Labor; das Vertragslabor bleibt unterscheidbar', () => {
    expect(lab?.kind).toBe('TOOL_CALLING');
    const gleicheArt = labs.filter((l) => l.kind === 'TOOL_CALLING');
    expect(gleicheArt.map((l) => [l.slug, istWerkzeugschleife(l.config)])).toEqual([
      ['tool-calling-offline-lab', false],
      ['werkzeug-labor', true],
      ['agenten-labor', true],
      ['mcp-labor', true],
      ['sicherheits-labor', true],
      ['mess-labor', true],
      ['governance-labor', true],
      ['enterprise-labor', true],
      ['code-labor', true],
      ['pipeline-labor', true],
    ]);
  });

  it('ist mit den neuen Konzepten verknüpft', () => {
    for (const slug of lab?.relatedConceptSlugs ?? []) expect(NEUE_KONZEPTE).toContain(slug);
  });

  it('schickt bei beiden Laboren keine Lösung an den Browser', () => {
    const oeffentlich = werkzeugschleifeClientConfigSchema.parse(
      toWerkzeugLaborClientConfig(lab?.config),
    );
    expect(JSON.stringify(oeffentlich)).not.toContain('loesung');
    expect(oeffentlich.aufgaben.map((a) => a.id)).toEqual(config.aufgaben.map((a) => a.id));

    const vertrag = labs.find((l) => l.slug === 'tool-calling-offline-lab');
    expect(JSON.stringify(toWerkzeugLaborClientConfig(vertrag?.config))).not.toContain(
      'erwartetGueltig',
    );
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

  it('lehnt unstimmige Aufgaben ab', () => {
    const [erste, zweite] = config.aufgaben;
    const ersterFall = zweite?.faelle[0];
    const letzter = ersterFall?.verlaeufe.at(-1);
    if (!erste || !zweite || !ersterFall || !letzter) throw new Error('Aufgaben fehlen.');
    const fehler = (aufgaben: unknown[]): string[] =>
      werkzeugschleifeConfigSchema
        .safeParse({ ...config, aufgaben })
        .error?.issues.map((i) => i.message) ?? [];
    const mitFall = (fall: unknown): unknown => ({
      ...zweite,
      faelle: [fall, ...zweite.faelle.slice(1)],
    });
    const mitSchritten = (schritte: unknown[]): unknown =>
      mitFall({
        ...ersterFall,
        verlaeufe: [...ersterFall.verlaeufe.slice(0, -1), { ...letzter, schritte }],
      });

    expect(fehler([erste, erste])).toContain('Doppelte Aufgabenkennung.');
    expect(fehler([erste, { ...zweite, start: zweite.loesung }])).toContain(
      'Die Starteinstellung löst die Aufgabe bereits.',
    );
    expect(fehler([erste, { ...zweite, loesung: zweite.start }])).toContain(
      'Die Musterlösung löst die Aufgabe nicht.',
    );
    expect(fehler([erste, { ...zweite, start: { runden: 'fuenf' } }])).toContain(
      'Unbekannte oder fehlende Einstellung.',
    );
    expect(
      fehler([erste, mitFall({ ...ersterFall, verlaeufe: ersterFall.verlaeufe.slice(0, -1) })]),
    ).toContain('Zu einer Einstellung fehlt der Verlauf.');
    expect(
      fehler([
        erste,
        mitFall({ ...ersterFall, verlaeufe: [...ersterFall.verlaeufe, { ...letzter, wenn: {} }] }),
      ]),
    ).toContain('Dieser Verlauf ist nie zu sehen.');

    const [aufruf, ergebnis, antwort] = letzter.schritte;
    expect(fehler([erste, mitSchritten([aufruf, antwort, aufruf, ergebnis, antwort])])).toContain(
      'Ein neuer Aufruf folgt auf unbeantwortete Aufrufe.',
    );
    expect(
      fehler([
        erste,
        mitSchritten([
          aufruf,
          { art: 'ergebnis', ergebnisse: [{ zu: 'aufruf_9', text: '18 Stück' }] },
          antwort,
        ]),
      ]),
    ).toEqual(
      expect.arrayContaining([
        'Ein Ergebnis gehört zu keinem offenen Aufruf.',
        'Ein Aufruf bleibt ohne Ergebnis, und die API lehnt das nicht ab.',
      ]),
    );
    expect(fehler([erste, mitSchritten([aufruf, ergebnis])])).toContain(
      'Der Verlauf endet mitten in einer Runde.',
    );
    expect(
      fehler([
        erste,
        mitSchritten([
          { art: 'aufruf', aufrufe: [{ id: 'aufruf_1', werkzeug: 'unbekannt', argumente: {} }] },
          ergebnis,
          antwort,
        ]),
      ]),
    ).toContain('Unbekanntes Werkzeug unbekannt.');
  });
});
