import { describe, expect, it } from 'vitest';
import { courseSchema } from '@/domain/content/schema';
import { course } from '@/content/course';
import { LearningGoal } from '@/generated/prisma/enums';
import {
  istGanzerKurs,
  istLernziel,
  LERNZIELE,
  lernzielBefunde,
  pfadModulSlugs,
  type KursFuerPfad,
} from '@/domain/path/lernziel';
import { pfadBegruendung } from '@/domain/placement/placement';

const kurs = courseSchema.parse(course);
const alle = kurs.modules.map((m) => m.slug);
const TECHNIK = [
  'technischer-arbeitsplatz',
  'git-grundlagen',
  'git-zusammenarbeit',
  'ai-coding',
  'ci-cd',
];

describe('Lernziel bestimmt den Zuschnitt des Pfads', () => {
  it('kennt genau die Ziele der Datenbank', () => {
    expect([...LERNZIELE].sort()).toEqual(Object.values(LearningGoal).sort());
    expect(istLernziel('LEADERSHIP')).toBe(true);
    expect(istLernziel('ADMIN')).toBe(false);
    expect(istLernziel(null)).toBe(false);
  });

  it('jeder Pfad trägt für sich: Voraussetzungen stehen im selben Pfad weiter vorn', () => {
    expect(lernzielBefunde(kurs)).toEqual([]);
  });

  it('Entwickler:innen bekommen den ganzen Kurs in Kursreihenfolge', () => {
    expect(istGanzerKurs('DEVELOPER')).toBe(true);
    expect(pfadModulSlugs('DEVELOPER', alle)).toEqual(alle);
  });

  it.each(['GENERAL', 'PRODUCT_ROLE', 'GOVERNANCE_ROLE', 'LEADERSHIP'] as const)(
    '%s: ohne Terminal und Git, mit verantwortungsvollem Einsatz, in Kursreihenfolge',
    (ziel) => {
      const pfad = pfadModulSlugs(ziel, alle);
      for (const technik of TECHNIK) expect(pfad).not.toContain(technik);
      expect(pfad.slice(0, 4)).toEqual([
        'orientierung',
        'llm-grundlagen',
        'prompting-grundlagen',
        'ki-verantwortung',
      ]);
      expect(pfad).toEqual(alle.filter((slug) => pfad.includes(slug)));
    },
  );

  it('Entscheider:innen bleiben kompakt, Product und Governance reichen bis Tool Calling', () => {
    // Vier Grundlagenmodule, dazu die Regeln und die Einführung in der eigenen Firma.
    expect(pfadModulSlugs('LEADERSHIP', alle)).toHaveLength(6);
    expect(pfadModulSlugs('LEADERSHIP', alle).slice(-2)).toEqual([
      'ki-governance',
      'enterprise-ai',
    ]);
    expect(pfadModulSlugs('GENERAL', alle)).toContain('rag-wissen-mit-quellen');
    expect(pfadModulSlugs('GENERAL', alle)).not.toContain('structured-outputs-tool-calling');
    expect(pfadModulSlugs('PRODUCT_ROLE', alle)).toContain('structured-outputs-tool-calling');
    expect(pfadModulSlugs('GOVERNANCE_ROLE', alle)).toContain('structured-outputs-tool-calling');
    // Diese Module brauchen kein Terminal, sind aber nur für KI-Produkte nötig.
    for (const slug of [
      'http-und-apis',
      'ki-apis-und-sdks',
      'tool-calling-praxis',
      'ki-agenten',
      'mcp',
    ]) {
      expect(pfadModulSlugs('PRODUCT_ROLE', alle)).toContain(slug);
      expect(pfadModulSlugs('GOVERNANCE_ROLE', alle)).not.toContain(slug);
    }
    // KI-Sicherheit und Evaluationen gehören zu beiden: wer Produkte plant und wer Systeme bewertet.
    for (const ziel of ['PRODUCT_ROLE', 'GOVERNANCE_ROLE'] as const) {
      expect(pfadModulSlugs(ziel, alle).slice(-4)).toEqual([
        'ki-sicherheit',
        'evaluationen',
        'ki-governance',
        'enterprise-ai',
      ]);
    }
    for (const ziel of ['GENERAL', 'LEADERSHIP'] as const) {
      expect(pfadModulSlugs(ziel, alle)).not.toContain('ki-sicherheit');
      expect(pfadModulSlugs(ziel, alle)).not.toContain('evaluationen');
    }
    expect(pfadModulSlugs('GENERAL', alle)).not.toContain('ki-governance');
    expect(pfadModulSlugs('GENERAL', alle)).not.toContain('enterprise-ai');
  });

  it('meldet eine Lektion, deren Begriff nur ein ausgelassenes Modul einführt', () => {
    const kaputt: KursFuerPfad = {
      modules: kurs.modules.map((m) =>
        m.slug === 'llm-grundlagen'
          ? {
              ...m,
              lessons: m.lessons.map((l, i) =>
                i === 0 ? { ...l, prerequisiteConceptSlugs: ['terminal-grundbegriffe'] } : l,
              ),
            }
          : m,
      ),
    };
    const befunde = lernzielBefunde(kaputt);
    expect(befunde.map((b) => b.where)).toContain(
      `lernziel:LEADERSHIP/lektion:${kurs.modules.find((m) => m.slug === 'llm-grundlagen')!.lessons[0]!.slug}`,
    );
    // Im ganzen Kurs steht das Terminal-Modul davor, dort ist alles in Ordnung.
    expect(befunde.some((b) => b.where.startsWith('lernziel:DEVELOPER'))).toBe(false);
  });

  it('meldet ein Modul, das es im Kurs nicht gibt', () => {
    const ohneRag: KursFuerPfad = {
      modules: kurs.modules.filter((m) => m.slug !== 'rag-wissen-mit-quellen'),
    };
    expect(lernzielBefunde(ohneRag).some((b) => b.message.includes('rag-wissen-mit-quellen'))).toBe(
      true,
    );
  });
});

describe('Begründung mit Lernziel', () => {
  it('nennt das Ziel und hält die Grundregel', () => {
    const text = pfadBegruendung(null, 'LEADERSHIP');
    expect(text).toContain('„Als Entscheider:in“');
    expect(text).toContain('nie eine Lektion übersprungen');
    expect(text).toContain('Alle weiteren Module bleiben offen.');
  });

  it('verspricht beim ganzen Kurs keine weiteren Module', () => {
    const text = pfadBegruendung('beginner', 'DEVELOPER');
    expect(text).toContain('alle Module');
    expect(text).not.toContain('weiteren Module');
  });
});
