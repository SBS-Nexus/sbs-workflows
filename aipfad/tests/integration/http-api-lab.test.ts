import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { httpApiConfigSchema } from '@/domain/labs/http-api-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 6: Modul und HTTP-Labor in der echten Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe6-http-api';
const LAB = 'http-api-lab';
const ZEITSTEMPEL = { completedAt: '2026-12-16T18:00:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'HTTP-Labor-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 6: HTTP & APIs (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen direkt hinter RAG', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'http-und-apis' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const rag = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'rag-wissen-mit-quellen' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(rag.order + 1);
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'anfrage-und-antwort',
      'methoden-und-statuscodes',
      'header-und-json',
      'api-schluessel-verwenden',
      'fehler-grenzen-wiederholungen',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt das Labor mit der neuen Lab-Art und unveränderter Konfiguration an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('HTTP_API');
    expect(httpApiConfigSchema.parse(lab.config)).toEqual(
      httpApiConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug)).toContain('sicher-wiederholen');
  });

  it('speichert den Abschluss nur für die angemeldete Person', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    expect((await listLabsWithStatus(anna)).find((l) => l.slug === LAB)?.completed).toBe(true);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
