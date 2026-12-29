import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { modellWerkstattConfigSchema } from '@/domain/labs/modell-werkstatt-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 19: Modul und Modell-Werkstatt in der echten Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe19-werkstatt';
const LAB = 'modell-werkstatt';
const ZEITSTEMPEL = { completedAt: '2026-12-22T09:00:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'Modell-Werkstatt-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 19: Fortgeschrittene Techniken (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen als letztes Modul, direkt hinter „CI/CD“', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'fortgeschrittene-techniken' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const davor = await prisma.courseModule.findUniqueOrThrow({ where: { slug: 'ci-cd' } });
    const letztes = await prisma.courseModule.findFirstOrThrow({
      where: { courseId: modul.courseId },
      orderBy: { order: 'desc' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(davor.order + 1);
    expect(letztes.slug).toBe('fortgeschrittene-techniken');
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'anpassen-oder-nachschlagen',
      'schlank-anpassen',
      'modelle-verkleinern',
      'nachdenken-lassen',
      'lange-kontexte-und-bilder',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt die Werkstatt mit der neuen Lab-Art und unveränderter Konfiguration an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('MODEL_WORKSHOP');
    expect(modellWerkstattConfigSchema.parse(lab.config)).toEqual(
      modellWerkstattConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug).sort()).toEqual(
      ['adapter', 'mehrheit-aus-mehreren-laeufen', 'mitte-des-kontexts', 'quantisierung'].sort(),
    );
  });

  it('speichert den Abschluss nur für die angemeldete Person', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    expect((await listLabsWithStatus(anna)).find((l) => l.slug === LAB)?.completed).toBe(true);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
