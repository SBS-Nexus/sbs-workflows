import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getNextStep, setzeLernziel } from '@/server/services/path-service';
import { finalisiereOnboarding, type OnboardingInput } from '@/server/services/onboarding-service';
import type { Lernziel } from '@/domain/path/lernziel';

/**
 * Das Lernziel bestimmt den Pfad (domain/path/lernziel.ts): nächster
 * Schritt, gespeicherte Lektionsliste und Begründung, auch nach einem
 * Wechsel des Ziels.
 */

const EMAIL = 'lernziel-pfad@integrationtest.local';

function einstellungen(learningGoal: Lernziel): OnboardingInput {
  return { learningGoal, experience: 'NONE', dailyTimeBudget: 20, pace: 'STEADY' };
}

async function neuerNutzer(ziel: Lernziel): Promise<string> {
  const user = await prisma.user.create({
    data: {
      email: EMAIL,
      name: 'Lernzieltest',
      passwordHash: await hashPassword('Testpasswort-123'),
    },
  });
  await finalisiereOnboarding(user.id, einstellungen(ziel), { art: 'uebersprungen' });
  return user.id;
}

/** Schließt alle Lektionen eines Moduls ab. */
async function modulAbschliessen(userId: string, modulSlug: string): Promise<void> {
  const lektionen = await prisma.lesson.findMany({
    where: { module: { slug: modulSlug } },
    select: { id: true },
  });
  for (const lektion of lektionen) {
    await prisma.lessonProgress.create({
      data: { userId, lessonId: lektion.id, state: 'COMPLETED', completedAt: new Date() },
    });
  }
}

async function ersteLektion(modulSlug: string): Promise<string> {
  const lektion = await prisma.lesson.findFirstOrThrow({
    where: { module: { slug: modulSlug } },
    orderBy: { order: 'asc' },
    select: { slug: true },
  });
  return lektion.slug;
}

describe('Lernziel und Pfad', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
  });
  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
  });

  it('Entscheider:in: nach der Orientierung geht es mit den LLM-Grundlagen weiter, nicht mit dem Terminal', async () => {
    const userId = await neuerNutzer('LEADERSHIP');
    await modulAbschliessen(userId, 'orientierung');
    const schritt = await getNextStep(userId);
    expect(schritt.kind === 'lesson' && schritt.lessonSlug).toBe(
      await ersteLektion('llm-grundlagen'),
    );

    const pfad = await prisma.learningPath.findFirstOrThrow({ where: { userId } });
    const terminal = await ersteLektion('technischer-arbeitsplatz');
    expect(pfad.lessonSlugs).not.toContain(terminal);
    expect(pfad.lessonSlugs).toContain(await ersteLektion('ki-verantwortung'));
    expect(pfad.rationale).toContain('„Als Entscheider:in“');
  });

  it('Entwickler:in: nach der Orientierung kommt der technische Arbeitsplatz', async () => {
    const userId = await neuerNutzer('DEVELOPER');
    await modulAbschliessen(userId, 'orientierung');
    const schritt = await getNextStep(userId);
    expect(schritt.kind === 'lesson' && schritt.lessonSlug).toBe(
      await ersteLektion('technischer-arbeitsplatz'),
    );
  });

  it('ist der zugeschnittene Pfad fertig, meldet der nächste Schritt das Ende', async () => {
    const userId = await neuerNutzer('LEADERSHIP');
    for (const modul of [
      'orientierung',
      'llm-grundlagen',
      'prompting-grundlagen',
      'ki-verantwortung',
      'ki-governance',
      'enterprise-ai',
    ]) {
      await modulAbschliessen(userId, modul);
    }
    expect((await getNextStep(userId)).kind).toBe('all-done');
  });

  it('ein Wechsel des Ziels gilt sofort und lässt den Fortschritt unberührt', async () => {
    const userId = await neuerNutzer('LEADERSHIP');
    await modulAbschliessen(userId, 'orientierung');
    const vorher = await prisma.lessonProgress.count({ where: { userId } });

    await setzeLernziel(userId, 'DEVELOPER');

    const schritt = await getNextStep(userId);
    expect(schritt.kind === 'lesson' && schritt.lessonSlug).toBe(
      await ersteLektion('technischer-arbeitsplatz'),
    );
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.learningGoal).toBe('DEVELOPER');
    const pfad = await prisma.learningPath.findFirstOrThrow({ where: { userId } });
    expect(pfad.lessonSlugs).toContain(await ersteLektion('technischer-arbeitsplatz'));
    expect(pfad.rationale).toContain('„Als Entwickler:in“');
    expect(await prisma.lessonProgress.count({ where: { userId } })).toBe(vorher);
  });
});
