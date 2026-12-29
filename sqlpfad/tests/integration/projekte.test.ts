import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEHRPLAN } from '@/content';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import { gibProjektAb, nimmProjektZurueck, sichereProjekt } from '@/server/actions/projekt-actions';
import { ladeLektionsstand } from '@/server/lernen/lektionsstand';
import { ladeProjekte, naechstesProjekt } from '@/server/lernen/projekte';

/** Projekte aus dem Betrieb: Stand, Vorschlag und Abgabe gegen echte Zeilen. */

const KONTO = vi.hoisted(() => ({ id: '' }));
vi.mock('@/server/auth/session', () => ({ requireUser: async () => ({ id: KONTO.id }) }));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));

const ADRESSE = 'projekte-betrieb@integrationtest.local';
const ERSTES = 'projekt-kundenliste';

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { email: ADRESSE } });
  const user = await prisma.user.create({
    data: {
      email: ADRESSE,
      name: 'Projekttest',
      passwordHash: await hashPassword('ein-testpasswort-123'),
    },
  });
  KONTO.id = user.id;
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: ADRESSE } });
});

const eintrag = async (slug: string) =>
  (await ladeProjekte(KONTO.id)).find((projekt) => projekt.slug === slug)!;

async function schliesseModulAb(modul: string): Promise<void> {
  const lektionen = await prisma.lesson.findMany({
    where: { module: { slug: modul } },
    select: { id: true },
  });
  await prisma.lessonProgress.createMany({
    data: lektionen.map(({ id }) => ({
      userId: KONTO.id,
      lessonId: id,
      state: 'COMPLETED' as const,
    })),
  });
}

describe('Projekte aus dem Betrieb', () => {
  it('stehen in Kursreihenfolge, mit Absender und Kurztext aus dem Lehrplan', async () => {
    const projekte = await ladeProjekte(KONTO.id);
    expect(projekte.map(({ slug, von, kurz }) => ({ slug, von, kurz }))).toEqual(
      LEHRPLAN.projekte.map(({ slug, von, kurz }) => ({ slug, von, kurz })),
    );
  });

  it('empfiehlt genau eines, passend zum Gelernten', async () => {
    const empfohlen = async () =>
      (await ladeProjekte(KONTO.id)).filter((p) => p.empfohlen).map((p) => p.slug);

    expect(await empfohlen()).toEqual([ERSTES]);
    await schliesseModulAb('modul-ausdruecke-und-funktionen');
    expect(await empfohlen()).toEqual(['projekt-rechnungen-faellig']);
    await sichereProjekt({ projektSlug: 'projekt-lager', sql: 'SELECT 1;', notizen: '' });
    expect(await empfohlen()).toEqual(['projekt-lager']);
  });

  it('bleibt abgegeben, wenn man danach nur sichert, bis man es zurücknimmt', async () => {
    const inhalt = { projektSlug: ERSTES, sql: 'SELECT Name FROM Kunden;', notizen: '' };
    expect((await gibProjektAb(inhalt)).gespeichert).toBe(true);
    expect((await eintrag(ERSTES)).zustand).toBe('fertig');

    await sichereProjekt({ ...inhalt, sql: 'SELECT Name, Stadt FROM Kunden;' });
    const abgabe = await prisma.projectSubmission.findFirstOrThrow({ where: { userId: KONTO.id } });
    expect(abgabe.status).toBe('SUBMITTED');
    expect(abgabe.submittedAt).not.toBeNull();
    expect(abgabe.sql).toContain('Stadt');

    await nimmProjektZurueck({ projektSlug: ERSTES });
    expect((await eintrag(ERSTES)).zustand).toBe('begonnen');
  });

  it('führt nach dem letzten Projekt zum ersten offenen zurück', async () => {
    expect((await naechstesProjekt(KONTO.id, ERSTES))?.slug).toBe('projekt-offene-auftraege');
    expect((await naechstesProjekt(KONTO.id, 'projekt-lager'))?.slug).toBe(ERSTES);
  });

  it('wird am Ende des passenden Moduls genannt und vorher nicht', async () => {
    const lektionen = await prisma.lesson.findMany({
      where: { module: { slug: 'modul-auswertungen-mit-fenstern' } },
      orderBy: { order: 'asc' },
      select: { id: true },
    });
    expect((await ladeLektionsstand(KONTO.id, lektionen[0]!.id)).projekt).toBeNull();
    expect((await ladeLektionsstand(KONTO.id, lektionen.at(-1)!.id)).projekt?.slug).toBe(
      'projekt-monatsumsatz',
    );
  });
});
