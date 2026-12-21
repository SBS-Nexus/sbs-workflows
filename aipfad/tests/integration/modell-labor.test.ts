import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { mlModellConfigSchema } from '@/domain/labs/ml-modell-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 3: Modul und Modell-Labor in der echten Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe3-modell';
const LAB = 'modell-labor';
const ZEITSTEMPEL = { completedAt: '2026-12-21T18:00:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'Modell-Labor-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 3: Maschinelles Lernen (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen direkt hinter „KI verantwortungsvoll einsetzen“', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'ml-grundlagen' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const davor = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'ki-verantwortung' },
    });
    const danach = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'git-grundlagen' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(davor.order + 1);
    expect(danach.order).toBe(modul.order + 1);
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'regeln-oder-beispiele',
      'wie-ein-modell-lernt',
      'auswendig-oder-verallgemeinert',
      'fehlalarm-oder-uebersehen',
      'daten-praegen-das-modell',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt das Labor mit der neuen Lab-Art und unveränderter Konfiguration an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('ML_MODEL');
    expect(mlModellConfigSchema.parse(lab.config)).toEqual(
      mlModellConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug)).toContain('ueberanpassung');
  });

  it('speichert den Abschluss nur für die angemeldete Person', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    expect((await listLabsWithStatus(anna)).find((l) => l.slug === LAB)?.completed).toBe(true);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
