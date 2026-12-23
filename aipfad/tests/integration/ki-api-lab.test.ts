import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { kiApiConfigSchema } from '@/domain/labs/ki-api-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 7: Modul und KI-API-Labor in der echten Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe7-ki-api';
const LAB = 'ki-api-lab';
const ZEITSTEMPEL = { completedAt: '2026-12-16T18:00:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'KI-API-Labor-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 7: KI-APIs & SDKs (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen zwischen HTTP und Tool Calling', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'ki-apis-und-sdks' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const http = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'http-und-apis' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(http.order + 1);
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'anfrage-an-ein-sprachmodell',
      'warum-die-antwort-endet',
      'token-kosten-grenzen',
      'antworten-im-strom',
      'sdk-und-modellversion',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt das Labor mit der neuen Lab-Art und unveränderter Konfiguration an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('AI_API');
    expect(kiApiConfigSchema.parse(lab.config)).toEqual(
      kiApiConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug)).toContain('token-abrechnung');
  });

  it('speichert den Abschluss nur für die angemeldete Person', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    expect((await listLabsWithStatus(anna)).find((l) => l.slug === LAB)?.completed).toBe(true);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
