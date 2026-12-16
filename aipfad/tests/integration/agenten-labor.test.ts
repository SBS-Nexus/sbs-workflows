import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { getLabBySlug, listLabsWithStatus } from '@/server/services/lab-service';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { werkzeugschleifeConfigSchema } from '@/domain/labs/werkzeugschleife-config';
import { labs as labDrafts } from '@/content/labs';

/** Stufe 11: Modul und Agenten-Labor in der Testdatenbank nach dem Seed. */
const SESSION_USER = vi.hoisted(() => ({ id: null as string | null }));
vi.mock('@/server/auth/session', () => ({
  requireUser: async () => {
    if (!SESSION_USER.id) throw new Error('Nicht angemeldet.');
    return { id: SESSION_USER.id };
  },
  getCurrentUser: async () => (SESSION_USER.id ? { id: SESSION_USER.id } : null),
}));

const PREFIX = 'stufe11-agenten-labor';
const LAB = 'agenten-labor';
const ZEITSTEMPEL = { completedAt: '2026-12-16T21:30:00.000Z' };

async function nutzer(kennung: string): Promise<string> {
  const row = await prisma.user.create({
    data: {
      email: `${kennung}-${PREFIX}@integrationtest.local`,
      name: 'Agenten-Labor-Test',
      passwordHash: await hashPassword('integration-test-passwort-123'),
    },
  });
  return row.id;
}

async function aufraeumen(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
}

describe('Stufe 11: KI-Agenten (echte Testdatenbank)', () => {
  let anna: string;
  let bert: string;

  beforeEach(async () => {
    SESSION_USER.id = null;
    await aufraeumen();
    anna = await nutzer('anna');
    bert = await nutzer('bert');
  });

  afterAll(aufraeumen);

  it('seedet fünf veröffentlichte Lektionen hinter „Tool Calling in der Praxis“', async () => {
    const modul = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'ki-agenten' },
      include: { lessons: { orderBy: { order: 'asc' }, include: { exercises: true } } },
    });
    const vorher = await prisma.courseModule.findUniqueOrThrow({
      where: { slug: 'tool-calling-praxis' },
    });
    expect(modul.status).toBe('PUBLISHED');
    expect(modul.order).toBe(vorher.order + 1);
    expect(modul.lessons.map((l) => l.slug)).toEqual([
      'fester-ablauf-oder-agent',
      'auftrag-mit-klarem-ende',
      'lange-laeufe',
      'grenzen-und-freigaben',
      'laeufe-pruefen',
    ]);
    expect(modul.lessons.flatMap((l) => l.exercises)).toHaveLength(20);
  });

  it('legt das Labor mit der vorhandenen Lab-Art an', async () => {
    const lab = await getLabBySlug(LAB);
    expect(lab.kind).toBe('TOOL_CALLING');
    expect(werkzeugschleifeConfigSchema.parse(lab.config)).toEqual(
      werkzeugschleifeConfigSchema.parse(labDrafts.find((l) => l.slug === LAB)?.config),
    );
    expect(lab.concepts.map((c) => c.slug)).toContain('eingriffspunkt');
  });

  it('speichert den Abschluss nur für die angemeldete Person und nur für dieses Labor', async () => {
    await expect(recordLabCompletionAction(LAB, ZEITSTEMPEL)).rejects.toThrow();
    SESSION_USER.id = anna;
    await recordLabCompletionAction(LAB, ZEITSTEMPEL);
    const vonAnna = await listLabsWithStatus(anna);
    expect(vonAnna.find((l) => l.slug === LAB)?.completed).toBe(true);
    expect(vonAnna.find((l) => l.slug === 'werkzeug-labor')?.completed).toBe(false);
    expect((await listLabsWithStatus(bert)).find((l) => l.slug === LAB)?.completed).toBe(false);
  });
});
