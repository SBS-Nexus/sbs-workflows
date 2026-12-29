import { describe, expect, it } from 'vitest';
import { BETRIEBS_AUFTRAEGE, BETRIEBS_PROJEKTE } from '@/content/betrieb-projekte';
import { rawCourse } from '@/content';
import { projects } from '@/content/projects';
import { PERSONEN, passenderAuftrag } from '@/lib/betrieb';
import referenz from '../../scripts/project-reference-solutions.json';

/** Projekte aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4). */
describe('Der Betrieb', () => {
  it('hat zu jedem Projekt genau einen Auftrag und umgekehrt', () => {
    expect(BETRIEBS_AUFTRAEGE.map((auftrag) => auftrag.slug)).toEqual(
      BETRIEBS_PROJEKTE.map((projekt) => projekt.slug),
    );
    expect(projects.map((projekt) => projekt.slug)).toEqual(
      expect.arrayContaining(BETRIEBS_PROJEKTE.map((projekt) => projekt.slug)),
    );
  });

  it('gehört zu den Modulen 5 bis 8, in Kursreihenfolge', () => {
    expect(BETRIEBS_AUFTRAEGE.map((auftrag) => auftrag.modul)).toEqual(
      rawCourse.modules.slice(4, 8).map((modul) => modul.slug),
    );
  });

  it('braucht nur Konzepte, die bis zum Ende des Moduls gelehrt werden', () => {
    for (const auftrag of BETRIEBS_AUFTRAEGE) {
      const stelle = rawCourse.modules.findIndex((modul) => modul.slug === auftrag.modul);
      const gelehrt = new Set(
        rawCourse.modules
          .slice(0, stelle + 1)
          .flatMap((modul) =>
            modul.lessons.flatMap((lektion) => [
              ...lektion.primaryConceptSlugs,
              ...(lektion.supportingConceptSlugs ?? []),
            ]),
          ),
      );
      const projekt = BETRIEBS_PROJEKTE.find((eintrag) => eintrag.slug === auftrag.slug)!;
      expect(
        projekt.conceptSlugs.filter((slug) => !gelehrt.has(slug)),
        auftrag.slug,
      ).toEqual([]);
    }
  });

  it('nennt nur Personen, die es im Betrieb gibt', () => {
    for (const auftrag of BETRIEBS_AUFTRAEGE) expect(PERSONEN[auftrag.von]).toBeDefined();
    // Das Team im Stundenzettel sind genau die vier Leute, ohne die Chefin.
    const start = BETRIEBS_PROJEKTE.find((projekt) => projekt.slug === 'stundenzettel')!
      .starterFiles[0]!.content;
    const team = [...start.match(/TEAM = \{(.+)\}/)![1]!.matchAll(/"(\w+)"/g)].map(([, n]) => n);
    const { chefin: _chefin, ...leute } = PERSONEN;
    expect(team).toEqual(Object.values(leute).map((person) => person.name.split(' ')[1]));
  });

  it('prüft jeden Meilenstein und jeden Test', () => {
    for (const projekt of BETRIEBS_PROJEKTE) {
      const benutzt = new Set(projekt.milestones.flatMap((meilenstein) => meilenstein.testIds));
      expect([...benutzt].sort(), projekt.slug).toEqual(projekt.tests.map((t) => t.id).sort());
      expect(Object.keys(referenz), projekt.slug).toContain(projekt.slug);
      // Ein Test ohne Erwartung und ohne Prüfung bestünde immer.
      for (const test of projekt.tests) {
        expect(test.expectedStdout ?? test.assertion, `${projekt.slug}/${test.id}`).toBeTruthy();
      }
    }
  });

  it('schlägt erst Begonnenes vor, dann das am besten Vorbereitete', () => {
    const offen = { zustand: 'offen' as const, gesamt: 4 };
    expect(
      passenderAuftrag([
        { slug: 'a', bekannt: 1, ...offen },
        { slug: 'b', bekannt: 3, ...offen },
      ]),
    ).toBe('b');
    expect(
      passenderAuftrag([
        { slug: 'a', bekannt: 4, ...offen },
        { slug: 'b', bekannt: 0, gesamt: 4, zustand: 'begonnen' },
      ]),
    ).toBe('b');
    expect(passenderAuftrag([{ slug: 'a', bekannt: 4, gesamt: 4, zustand: 'fertig' }])).toBeNull();
  });
});
