import { describe, expect, it } from 'vitest';
import { concepts } from '@/content/concepts';
import { course } from '@/content/course';
import { baueLandkarte, einfuehrung, knotenpunkte } from '@/domain/content/landkarte';

const karte = baueLandkarte(course, concepts);

describe('Wissenslandkarte', () => {
  it('zeigt jeden Begriff genau einmal', () => {
    const gezeigt = karte.felder.flatMap((feld) => feld.module.flatMap((modul) => modul.begriffe));
    expect([...gezeigt].sort()).toEqual(concepts.map((konzept) => konzept.slug).sort());
    expect(Object.keys(karte.begriffe)).toHaveLength(concepts.length);
  });

  it('hat in jedem Modul mindestens einen Begriff', () => {
    for (const modul of karte.felder.flatMap((feld) => feld.module)) {
      expect(modul.begriffe.length, modul.slug).toBeGreaterThan(0);
    }
  });

  it('kennt jede Verbindung in beide Richtungen', () => {
    for (const begriff of Object.values(karte.begriffe)) {
      for (const davor of begriff.davor) {
        expect(karte.begriffe[davor]?.danach, `${davor} vor ${begriff.slug}`).toContain(
          begriff.slug,
        );
      }
      for (const danach of begriff.danach) {
        expect(karte.begriffe[danach]?.davor, `${danach} nach ${begriff.slug}`).toContain(
          begriff.slug,
        );
      }
    }
  });

  it('nennt die Lektion, die den Begriff einführt', () => {
    expect(einfuehrung(course, 'gibt-es-nicht')).toBeNull();
    for (const begriff of Object.values(karte.begriffe)) {
      const lektion = course.modules
        .flatMap((modul) => modul.lessons)
        .find((l) => l.slug === begriff.lektion.slug);
      expect(lektion?.primaryConceptSlugs, begriff.slug).toContain(begriff.slug);
    }
  });

  it('schlägt als Einstieg die Begriffe mit den meisten Folgebegriffen vor', () => {
    const einstiege = knotenpunkte(karte, 3).map((slug) => karte.begriffe[slug]!.danach.length);
    const alle = Object.values(karte.begriffe).map((begriff) => begriff.danach.length);
    expect(einstiege).toHaveLength(3);
    expect(einstiege[0]).toBe(Math.max(...alle));
  });
});
