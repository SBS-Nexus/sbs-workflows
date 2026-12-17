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
 * Stufe 20: Stellung im Kurs, Rechtsaussagen nur in der Anbieter-Lektion, lösbare
 * Aufgaben, nachgerechnete Kosten und Zeiten und das Enterprise-Labor, das nur aus Daten für die Technik des Werkzeug-Labors besteht.
 */

const NEUE_KONZEPTE = [
  'anwendungsfall-auswaehlen',
  'ausgangswert',
  'kaufen-oder-bauen',
  'gesamtkosten',
  'anbieterpruefung',
  'ausstieg-planen',
  'pilot-mit-ende',
  'einfuehrung-begleiten',
  'schatten-ki',
  'ki-portfolio',
];

const kurs = courseSchema.parse(course);
const konzepte = conceptDrafts.map((c) => conceptSchema.parse(c));
const labs = labDrafts.map((l) => labSchema.parse(l));
const modul = kurs.modules.find((m) => m.slug === 'enterprise-ai');
const aufgaben: ExerciseContent[] = modul?.lessons.flatMap((l) => l.exercises) ?? [];
const lab = labs.find((l) => l.slug === 'enterprise-labor');

describe('Modul „Enterprise AI“', () => {
  it('ist veröffentlicht und steht direkt hinter „KI-Governance“', () => {
    expect(modul?.status).toBe('PUBLISHED');
    const reihenfolge = kurs.modules.map((m) => m.slug);
    expect(reihenfolge[reihenfolge.indexOf('enterprise-ai') - 1]).toBe('ki-governance');
  });

  it('braucht nur „KI-Governance“ und steht in denselben Pfaden', () => {
    expect(modul?.prerequisiteModuleSlugs).toEqual(['ki-governance']);
    const alle = kurs.modules.map((m) => m.slug);
    for (const ziel of LERNZIELE) {
      const pfad = pfadModulSlugs(ziel, alle);
      expect(pfad.includes('enterprise-ai'), ziel).toBe(pfad.includes('ki-governance'));
    }
    // Diese Begriffe führen Module ein, die in manchen dieser Pfade fehlen.
    expect(JSON.stringify([modul, lab])).not.toMatch(/\bMCP\b|\bAgent|\bRAG\b|Tool Calling/);
  });

  it('macht Rechtsaussagen nur in der Anbieter-Lektion, dort mit Rechtsstand und Kennzeichnung', () => {
    const stand = '17. Dezember 2026';
    expect(modul?.rationale).toContain(`Stand der Rechtslage: ${stand}`);
    expect(modul?.rationale).toContain('keine individuelle Rechtsberatung');
    const RECHT = /\bArt\. \d|DSGVO|Datenverordnung|KI-Verordnung/;
    const mitRecht = modul?.lessons.filter((l) => RECHT.test(JSON.stringify(l))) ?? [];
    expect(mitRecht.map((l) => l.slug)).toEqual(['den-anbieter-pruefen']);
    expect(JSON.stringify(lab)).not.toMatch(RECHT);
    expect(mitRecht[0]?.mentalModel).toContain(`Rechtsstand: ${stand}, keine Rechtsberatung.`);
    for (const schritt of mitRecht[0]?.workedExample?.annotations ?? []) {
      expect(schritt.text).toMatch(/^(Fakt|Auslegung|Empfehlung): /);
    }
  });

  it('nennt beim Anbieterwechsel den Tag, ab dem Gebühren wegfallen', () => {
    const text = JSON.stringify(modul);
    expect(text).toContain('Ab dem 12. Januar 2027');
    const graz = JSON.stringify(aufgaben.find((a) => a.slug === 'ent-wechsel-in-graz'));
    expect(graz).toContain('Im März 2027');
    expect(graz).toContain('seit Januar 2027');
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

  const beispiel = (slug: string): string => {
    const lektion = modul?.lessons.find((l) => l.slug === slug);
    if (!lektion) throw new Error(`Lektion fehlt: ${slug}`);
    return JSON.stringify([lektion.everydayProblem, lektion.workedExample]);
  };
  const euro = (betrag: number): string => `${betrag.toLocaleString('de-DE')} Euro`;

  it.each([
    // 40 Angebote je 15 Minuten; mit KI neun Minuten.
    ['ent-was-bringt-die-idee', [(40 * 15) / 60, (40 * (15 - 9)) / 60]],
    // 36 Monate zu 400 Euro, dazu einmalig 3.600 Euro.
    ['ent-drei-jahre-rechnen', [36 * 400, 36 * 400 + 3600]],
    // Vier Geübte mit zehn, vier Ungeübte mit 30 Minuten; vorher 24.
    ['ent-schnitt-und-gruppen', [(4 * 10 + 4 * 30) / 8, 30 - 24]],
    ['ent-kosten-je-stunde', [600 / 30, 200 / 4]],
  ])('%s: rechnet richtig', (slug, erwartet) => {
    const payload = aufgaben.find((a) => a.slug === slug)?.payload;
    if (payload?.kind !== 'fillIn') throw new Error('Rechenaufgabe fehlt.');
    expect(payload.blanks.map((b) => Number(b.accepted[0]))).toEqual(erwartet);
  });

  it('rechnet den Nutzen in der Gärtnerei richtig', () => {
    const text = beispiel('den-richtigen-anfang-waehlen');
    expect((200 * 6) / 60).toBe(20);
    expect(text).toContain('Das sind 20 Stunden.');
    expect(((200 - 60) * 6) / 60).toBe(14);
    expect(text).toContain('Es bleiben 140 Anfragen und 14 Stunden.');
    const ersparnis = (140 * (6 - 4)) / 60;
    expect(ersparnis).toBeGreaterThan(4.5);
    expect(ersparnis).toBeLessThan(5);
    expect(text).toContain('gut viereinhalb Stunden in der Woche');
  });

  it('rechnet Kaufen gegen Bauen über drei Jahre richtig', () => {
    const text = beispiel('kaufen-anpassen-oder-bauen');
    const EINFUEHRUNG = 6000;
    const gebuehren = 36 * 900;
    const betrieb = 36 * 1000;
    for (const betrag of [
      gebuehren,
      gebuehren + EINFUEHRUNG,
      betrieb,
      30_000 + betrieb + EINFUEHRUNG,
    ]) {
      expect(text).toContain(euro(betrag));
    }
    // Ohne Betrieb sähe der eigene Bau billiger aus; genau das behauptet der Einkauf.
    expect(30_000).toBeLessThan(gebuehren);
    expect(3 * 52 * 2).toBeGreaterThan(300);
  });

  it('rechnet Erprobung, Einführung und den teuren Assistenten richtig', () => {
    const text = beispiel('klein-erproben-dann-fuer-alle');
    expect((4 * 9 + 4 * 12 + 4 * 18) / 12).toBe(13);
    expect(text).toContain('im Schnitt noch 13 Minuten');
    expect(text).toContain('neun Minuten, die Neugierigen zwölf, die Zweifelnden 18');
    expect(text).toContain('70 von 85');
    expect(text).toContain(`Die übrigen ${85 - 70} `);
    const verlag = JSON.stringify(aufgaben.find((a) => a.slug === 'ent-schon-so-viel-bezahlt'));
    expect(verlag).toContain('1.500 Euro im Monat');
    expect(verlag).toContain(euro(3 * 1500));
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

describe('Enterprise-Labor', () => {
  const config = werkzeugschleifeConfigSchema.parse(lab?.config);

  function faelle(aufgabe: string): { id: string; verlaeufe: readonly Verlauf[] }[] {
    const gefunden = config.aufgaben.find((a) => a.id === aufgabe);
    if (!gefunden) throw new Error(`Aufgabe fehlt: ${aufgabe}`);
    return gefunden.faelle;
  }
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
    const uebertrieben: Record<string, Record<string, string>[]> = {
      'idee-auswaehlen': [{ auswahl: 'sicher' }, { einfach: 'gutachten' }, { messung: 'jahr' }],
      'anbieter-pruefen': [
        { fragen: 'zweihundert' },
        { nachweis: 'gutachter' },
        { ausstieg: 'doppelt' },
      ],
      'erproben-und-einfuehren': [
        { ende: 'fehlerfrei' },
        { gruppe: 'alle' },
        { danach: 'pruefung' },
      ],
      'alle-im-blick': [{ heimlich: 'abmahnen' }, { kosten: 'freigabe' }, { rundgang: 'taeglich' }],
    };
    expect(Object.keys(uebertrieben)).toEqual(config.aufgaben.map((a) => a.id));
    for (const aufgabe of config.aufgaben) {
      for (const wahl of uebertrieben[aufgabe.id] ?? []) {
        // Alles andere ist richtig gewählt: Es scheitert wirklich an der Übertreibung.
        const lauf = fuehreAus(aufgabe.faelle, { ...aufgabe.loesung, ...wahl });
        expect(lauf?.geloest, JSON.stringify(wahl)).toBe(false);
      }
    }
  });

  const finde = (aufgabe: string, fall: string, muster: RegExp): string => {
    const texte = faelle(aufgabe)
      .filter((f) => f.id === fall)
      .flatMap((f) => f.verlaeufe)
      .map((v) => `${v.hinweis} ${JSON.stringify(v.schritte)}`);
    const treffer = texte.find((t) => muster.test(t));
    if (!treffer) throw new Error(`Verlauf fehlt: ${fall}`);
    return treffer;
  };

  it('rechnet den zweiten Anbieter, den vergessenen Einsatz und den täglichen Rundgang richtig', () => {
    const doppelt = finde('anbieter-pruefen', 'wechsel', /nie benutzt/);
    const [monate = 0, preis = 0] = zahlen(doppelt, /(\d+) Monate zu je (\d+) Euro/);
    expect(doppelt).toContain(`${(monate * preis).toLocaleString('de-DE')} Euro`);

    const vergessen = faelle('alle-im-blick').find((f) => f.id === 'vergessen');
    const [kosten = 0] = zahlen(JSON.stringify(vergessen), /kostet (\d+) Euro im Monat/);
    const zufall = finde('alle-im-blick', 'vergessen', /Verantwortlich: niemand/);
    const [leer = 0] = zahlen(zufall, /Seit (\d+) Monaten/);
    expect(zufall).toContain(`${(leer * kosten).toLocaleString('de-DE')} Euro`);

    expect(3 * 0.5 * 5).toBe(7.5);
    const taeglich = finde('alle-im-blick', 'vergessen', /Jeden Morgen/);
    expect(taeglich).toContain('drei Leute eine halbe Stunde lang');
    expect(taeglich).toContain('siebeneinhalb Stunden');
  });

  it('rechnet die Erprobung stimmig: Schnitt der Gruppe und falsche Auskünfte je Person', () => {
    expect(finde('erproben-und-einfuehren', 'stichtag', /Sieben Minuten je Antwort/)).toContain(
      'Ziel waren höchstens acht',
    );
    // Halb begeistert, halb skeptisch: fünf und neun Minuten ergeben sieben.
    expect((5 + 9) / 2).toBe(7);
    expect(finde('erproben-und-einfuehren', 'skeptische', /Skeptische: neun/)).toContain(
      'Begeisterte: fünf Minuten. Skeptische: neun Minuten. Vorher brauchten alle zehn.',
    );
    // Jede Person hat bis mittags gleich viele falsche Antworten verschickt.
    expect(finde('erproben-und-einfuehren', 'rueckgabe', /1\.500/)).toContain('300 Leute');
    expect(finde('erproben-und-einfuehren', 'rueckgabe', /bis mittags 60/)).toContain(
      'Zwölf Leute',
    );
    expect(1500 / 300).toBe(60 / 12);
  });
});
