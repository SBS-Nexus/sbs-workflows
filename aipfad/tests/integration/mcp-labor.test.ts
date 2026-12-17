import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { werkzeugschleifeConfigSchema } from '@/domain/labs/werkzeugschleife-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 12: Modul und MCP-Labor in der Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe12-mcp-labor';
const LAB = 'mcp-labor';
const ZEITSTEMPEL = { completedAt: '2026-12-17T09:30:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'MCP-Labor-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 12: MCP (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen hinter „KI-Agenten“', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'mcp' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const vorher = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'ki-agenten' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(vorher.order + 1);
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'ein-anschluss-fuer-viele',
      'was-ein-server-anbietet',
      'lokal-oder-entfernt',
      'fremden-server-pruefen',
      'viele-server-im-betrieb',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt das Labor mit der vorhandenen Lab-Art an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('TOOL_CALLING');
    expect(werkzeugschleifeConfigSchema.parse(lab.config)).toEqual(
      werkzeugschleifeConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug)).toContain('werkzeugliste-pruefen');
  });

  it('speichert den Abschluss nur für die angemeldete Person und nur für dieses Labor', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    const vonAnna = await listLabsWithStatus(anna);
    expect(vonAnna.find((l) => l.slug === LAB)?.completed).toBe(true);
    expect(vonAnna.find((l) => l.slug === 'agenten-labor')?.completed).toBe(false);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
