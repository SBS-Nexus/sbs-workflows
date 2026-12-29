import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import './setup';
import { AUFTRAEGE } from '@/content/auftraege';
import { auftragSchluessel, zielSchluessel } from '@/domain/auftraege/auftrag';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import {
  auftraegeMitStand,
  auftragZurLektion,
  vergebeneAuftragsSchluessel,
} from '@/server/services/auftrag-service';
import { submitAttempt } from '@/server/services/exercise-service';
import { sucheintraege } from '@/server/services/sucheintraege';
import { musterloesung } from '../musterloesung';

/**
 * Aufträge gegen die echte Datenbank: Jedes bestandene Ziel wird einmal
 * festgehalten, nur für die eigene Person, und bleibt, wenn der Versuch
 * nach Ablauf seiner Frist gelöscht ist.
 */
describe('Aufträge aus dem Betrieb', () => {
  const email = 'auftraege@integrationtest.local';
  const auftrag = AUFTRAEGE[0]!;
  let userId: string;

  async function aufraeumen(): Promise<void> {
    await prisma.user.deleteMany({ where: { email } });
  }

  beforeEach(async () => {
    await aufraeumen();
    const user = await prisma.user.create({
      data: { email, name: 'Aufträge', passwordHash: await hashPassword('ein-testpasswort-123') },
    });
    userId = user.id;
  });
  afterEach(aufraeumen);

  const loese = (index: number): ReturnType<typeof submitAttempt> => {
    const { slug, payload } = auftrag.ziele[index]!.aufgabe;
    return submitAttempt(userId, {
      exerciseSlug: slug,
      durationMs: 1000,
      submission: musterloesung(payload),
      isReview: false,
    });
  };

  const stand = async () =>
    (await auftraegeMitStand(userId)).auftraege.find((e) => e.auftrag.slug === auftrag.slug)!.stand;

  it('legt jede Aufgabe ohne Lektion an, samt Begriffen', async () => {
    const slugs = AUFTRAEGE.flatMap((a) => a.ziele.map((ziel) => ziel.aufgabe.slug));
    const aufgaben = await prisma.exercise.findMany({
      where: { slug: { in: slugs } },
      include: { concepts: true },
    });
    expect(aufgaben).toHaveLength(slugs.length);
    for (const aufgabe of aufgaben) {
      expect(aufgabe.lessonId, aufgabe.slug).toBeNull();
      expect(aufgabe.concepts.length, aufgabe.slug).toBeGreaterThan(0);
    }
  });

  it('hält ein Ziel erst fest, wenn es bestanden ist, und dann nur einmal', async () => {
    const { slug } = auftrag.ziele[0]!.aufgabe;
    const falsch = await submitAttempt(userId, {
      exerciseSlug: slug,
      durationMs: 1000,
      submission: { kind: 'multipleChoice', optionIds: ['kalender'] },
      isReview: false,
    });
    expect(falsch.outcome).not.toBe('PASSED');
    expect((await stand()).zustand).toBe('offen');

    await loese(0);
    await loese(0);
    expect(await vergebeneAuftragsSchluessel(userId)).toEqual(
      new Set([zielSchluessel(auftrag.slug, auftrag.ziele[0]!.slug)]),
    );
    expect(await stand()).toMatchObject({ erledigt: 1, zustand: 'begonnen' });
  });

  it('schließt den Auftrag mit dem letzten Ziel ab und behält ihn ohne Versuche', async () => {
    for (const index of auftrag.ziele.keys()) await loese(index);
    expect(await vergebeneAuftragsSchluessel(userId)).toContain(auftragSchluessel(auftrag.slug));

    await prisma.attempt.deleteMany({ where: { userId } });
    expect((await stand()).zustand).toBe('fertig');
    expect(await auftragZurLektion(userId, auftrag.ziele[0]!.lektion)).toBeNull();
    // Der nächste Vorschlag ist ein anderer.
    expect((await auftraegeMitStand(userId)).passend).not.toBe(auftrag.slug);
  });

  it('empfiehlt den Auftrag, für den die Lektionen schon abgeschlossen sind', async () => {
    expect((await auftraegeMitStand(userId)).passend).toBe(AUFTRAEGE[0]!.slug);

    const ziel = AUFTRAEGE[3]!;
    for (const { lektion } of ziel.ziele) {
      const { id: lessonId } = await prisma.lesson.findUniqueOrThrow({ where: { slug: lektion } });
      await prisma.lessonProgress.create({
        data: { userId, lessonId, state: 'COMPLETED', completedAt: new Date() },
      });
    }
    const { passend, auftraege } = await auftraegeMitStand(userId);
    expect(passend).toBe(ziel.slug);
    expect(auftraege[3]!.lektionen.map((lektion) => lektion?.zustand)).toEqual(
      ziel.ziele.map(() => 'fertig'),
    );
  });

  it('steht in der Schnellsuche mit eigenem Stand', async () => {
    await loese(0);
    const treffer = (await sucheintraege(userId)).filter((e) => e.kind === 'auftrag');
    expect(treffer).toHaveLength(AUFTRAEGE.length);
    expect(treffer[0]).toMatchObject({
      title: auftrag.titel,
      href: `/auftraege/${auftrag.slug}/1`,
      hint: 'begonnen',
    });
    expect(treffer[1]?.hint).toBeUndefined();
  });
});
