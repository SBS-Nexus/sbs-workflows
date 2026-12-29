import { describe, expect, it } from 'vitest';
import { AUFTRAEGE } from '@/content/auftraege';
import { concepts } from '@/content/concepts';
import { course } from '@/content/course';
import {
  auftragSchluessel,
  auftragsStand,
  validateAuftraege,
  zielSchluessel,
  zielVonAufgabe,
} from '@/domain/auftraege/auftrag';
import { courseSchema } from '@/domain/content/schema';
import { gradeSubmission } from '@/domain/grading/grade';
import { passenderAuftrag } from '@/lib/betrieb';
import { musterloesung } from '../musterloesung';

/**
 * Aufträge aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4).
 */
const kurs = courseSchema.parse(course);
const modulVon = new Map(kurs.modules.flatMap((m) => m.lessons.map((l) => [l.slug, m.slug])));
const ziele = AUFTRAEGE.flatMap((auftrag) => auftrag.ziele);

describe('Inhalt der Aufträge', () => {
  it('besteht dieselbe Prüfung wie der Kurs, ohne Hinweis', () => {
    expect(
      validateAuftraege({
        auftraege: AUFTRAEGE,
        course: kurs,
        conceptSlugs: new Set(concepts.map((c) => c.slug)),
      }),
    ).toEqual([]);
  });

  it('meldet eine fremde Lektion, einen fremden Begriff und doppelte Kennungen', () => {
    const [erster] = AUFTRAEGE;
    const [ziel, zweites] = erster!.ziele;
    const kaputt = {
      ...erster!,
      ziele: [
        { ...ziel!, lektion: 'gibt-es-nicht' },
        { ...zweites!, lektion: 'commit-schreiben' },
        zweites!,
      ],
    };
    const meldungen = validateAuftraege({
      auftraege: [kaputt],
      course: kurs,
      conceptSlugs: new Set(concepts.map((c) => c.slug)),
    }).map((befund) => befund.message);
    expect(meldungen).toContain('Lektion "gibt-es-nicht" existiert nicht.');
    expect(meldungen).toContain(
      'Begriff "vertrauliche-eingaben" kommt in Lektion "commit-schreiben" nicht vor.',
    );
    expect(meldungen).toContain('Doppelter Ziel-Slug.');
  });

  it('braucht jedes Modul des Kurses mindestens einmal', () => {
    const gebraucht = new Set(ziele.map((ziel) => modulVon.get(ziel.lektion)));
    expect(kurs.modules.map((m) => m.slug).filter((slug) => !gebraucht.has(slug))).toEqual([]);
  });

  it.each(AUFTRAEGE.map((a) => [a.slug, a] as const))(
    '%s: verbindet mehrere Module und wechselt die Aufgabenform',
    (_slug, auftrag) => {
      const beteiligteModule = new Set(auftrag.ziele.map((ziel) => modulVon.get(ziel.lektion)));
      expect(beteiligteModule.size).toBeGreaterThanOrEqual(3);
      const formen = new Set(auftrag.ziele.map((ziel) => ziel.aufgabe.payload.kind));
      expect(formen.size).toBeGreaterThanOrEqual(3);
      for (const { aufgabe } of auftrag.ziele) {
        expect(aufgabe.type).toBe('TRANSFER');
        expect(aufgabe.transferContext).not.toBe('');
        expect(aufgabe.hints.length, aufgabe.slug).toBeGreaterThanOrEqual(2);
      }
    },
  );

  it.each(ziele.map((ziel) => [ziel.aufgabe.slug, ziel.aufgabe] as const))(
    '%s ist mit der hinterlegten Lösung bestehbar',
    (_slug, aufgabe) => {
      const ergebnis = gradeSubmission({
        payload: aufgabe.payload,
        submission: musterloesung(aufgabe.payload),
      });
      expect(ergebnis.outcome).toBe('PASSED');
    },
  );
});

describe('Stand eines Auftrags', () => {
  const auftrag = AUFTRAEGE[0]!;
  const schluessel = auftrag.ziele.map((ziel) => zielSchluessel(auftrag.slug, ziel.slug));

  it('geht von offen über begonnen zu fertig', () => {
    expect(auftragsStand(auftrag, new Set())).toMatchObject({ erledigt: 0, zustand: 'offen' });
    expect(auftragsStand(auftrag, new Set([schluessel[1]!]))).toMatchObject({
      erledigt: 1,
      gesamt: auftrag.ziele.length,
      zustand: 'begonnen',
    });
    expect(auftragsStand(auftrag, new Set(schluessel)).zustand).toBe('fertig');
  });

  it('bleibt fertig, auch wenn später ein Ziel dazukommt', () => {
    const stand = auftragsStand(
      auftrag,
      new Set([auftragSchluessel(auftrag.slug), ...schluessel.slice(1)]),
    );
    expect(stand.zustand).toBe('fertig');
    expect(stand.ziele[0]?.erledigt).toBe(false);
  });

  it('findet zu einer Aufgabe ihr Ziel und zu Lektionsaufgaben keins', () => {
    const ziel = auftrag.ziele[2]!;
    expect(zielVonAufgabe(AUFTRAEGE, ziel.aufgabe.slug)).toEqual({ auftrag, ziel });
    expect(zielVonAufgabe(AUFTRAEGE, kurs.modules[0]!.lessons[0]!.exercises[0]!.slug)).toBeNull();
  });
});

describe('Welcher Auftrag jetzt passt', () => {
  const eintrag = (
    slug: string,
    zustand: 'offen' | 'begonnen' | 'fertig',
    bekannt: number,
  ): Parameters<typeof passenderAuftrag>[0][number] => ({ slug, zustand, bekannt, gesamt: 4 });

  it('nimmt einen begonnenen vor allen anderen', () => {
    expect(passenderAuftrag([eintrag('a', 'offen', 4), eintrag('b', 'begonnen', 0)])).toBe('b');
  });

  it('nimmt sonst den, für den am meisten gelernt ist, bei Gleichstand den früheren', () => {
    expect(passenderAuftrag([eintrag('a', 'offen', 1), eintrag('b', 'offen', 3)])).toBe('b');
    expect(passenderAuftrag([eintrag('a', 'offen', 2), eintrag('b', 'offen', 2)])).toBe('a');
  });

  it('lässt fertige aus und empfiehlt am Ende nichts mehr', () => {
    expect(passenderAuftrag([eintrag('a', 'fertig', 4), eintrag('b', 'offen', 0)])).toBe('b');
    expect(passenderAuftrag([eintrag('a', 'fertig', 4)])).toBeNull();
    expect(passenderAuftrag([])).toBeNull();
  });
});
