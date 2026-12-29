import { randomBytes } from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { prisma, createTestUser, deleteTestUser } from './helpers';
import {
  __hashTokenForTests,
  applyRetentionPolicy,
  pruneExpiredSessions,
} from '@/server/auth/session';
import { verifyPassword } from '@/server/auth/password';
import {
  getProjectTests,
  getProjectView,
  listProjects,
  saveProjectDraft,
  submitProject,
} from '@/server/services/project-service';
import { listBetriebsProjekte, naechstesProjekt } from '@/server/services/betrieb-service';
import { getLessonView } from '@/server/services/lesson-service';
import { BETRIEBS_AUFTRAEGE } from '@/content/betrieb-projekte';

let userId: string;

beforeEach(async () => {
  const user = await createTestUser();
  userId = user.id;
});

afterEach(async () => {
  await deleteTestUser(userId);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Konten und Sitzungen', () => {
  it('legt Konten mit gehashtem Passwort an', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

    // Seit E4.4 optional (Konten aus dem gemeinsamen Konto haben keins).
    const gespeichert = user.passwordHash ?? '';
    expect(gespeichert).not.toContain('einTestPasswort2026');
    expect(gespeichert.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('einTestPasswort2026', gespeichert)).toBe(true);
  });

  it('verhindert doppelte E-Mail-Adressen', async () => {
    const bestehend = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

    await expect(
      prisma.user.create({
        data: { email: bestehend.email, name: 'Zweite', passwordHash: 'scrypt$1$1$1$a$b' },
      }),
    ).rejects.toThrow();
  });

  it('speichert Sitzungen nur als Hash', async () => {
    const token = randomBytes(32).toString('base64url');

    await prisma.authSession.create({
      data: {
        userId,
        tokenHash: __hashTokenForTests(token),
        csrfSecret: 'geheim',
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    const gespeichert = await prisma.authSession.findFirstOrThrow({ where: { userId } });
    expect(gespeichert.tokenHash).not.toBe(token);
    expect(gespeichert.tokenHash).toHaveLength(64);

    const gefunden = await prisma.authSession.findUnique({
      where: { tokenHash: __hashTokenForTests(token) },
    });
    expect(gefunden?.id).toBe(gespeichert.id);
  });

  it('entfernt abgelaufene Sitzungen', async () => {
    await prisma.authSession.create({
      data: {
        userId,
        tokenHash: __hashTokenForTests('abgelaufen'),
        csrfSecret: 'geheim',
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    await prisma.authSession.create({
      data: {
        userId,
        tokenHash: __hashTokenForTests('gueltig'),
        csrfSecret: 'geheim',
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    await pruneExpiredSessions();

    const verbleibend = await prisma.authSession.findMany({ where: { userId } });
    expect(verbleibend).toHaveLength(1);
    expect(verbleibend[0]?.tokenHash).toBe(__hashTokenForTests('gueltig'));
  });

  it('löscht Sitzungen mit dem Konto', async () => {
    await prisma.authSession.create({
      data: {
        userId,
        tokenHash: __hashTokenForTests('mitkonto'),
        csrfSecret: 'geheim',
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    await prisma.user.delete({ where: { id: userId } });
    expect(await prisma.authSession.count({ where: { userId } })).toBe(0);
  });
});

describe('Aufbewahrungsfrist', () => {
  it('entfernt Versuchsdaten, die älter als die konfigurierte Frist sind', async () => {
    const exercise = await prisma.exercise.findFirstOrThrow({ select: { id: true } });

    const alt = await prisma.attempt.create({
      data: {
        userId,
        exerciseId: exercise.id,
        submittedCode: 'alt',
        result: 'PASSED',
        createdAt: new Date(Date.now() - 400 * 24 * 3600 * 1000),
      },
    });
    const neu = await prisma.attempt.create({
      data: { userId, exerciseId: exercise.id, submittedCode: 'neu', result: 'PASSED' },
    });

    await applyRetentionPolicy();

    expect(await prisma.attempt.findUnique({ where: { id: alt.id } })).toBeNull();
    expect(await prisma.attempt.findUnique({ where: { id: neu.id } })).not.toBeNull();
  });
});

describe('Projektwerkstatt', () => {
  it('listet alle veröffentlichten Projekte mit Startstatus', async () => {
    const projects = await listProjects(userId);

    expect(projects.length).toBeGreaterThanOrEqual(2);
    expect(projects.every((p) => p.status === 'NOT_STARTED')).toBe(true);
    expect(projects.every((p) => p.milestoneCount >= 2)).toBe(true);
  });

  it('liefert Startdateien und Meilensteine', async () => {
    const project = await getProjectView(userId, 'begruessung-und-altersrechner');

    expect(project).not.toBeNull();
    expect(project!.files).toHaveLength(1);
    expect(project!.files[0]?.path).toBe('main.py');
    expect(project!.milestones.length).toBeGreaterThanOrEqual(3);
    expect(project!.tests.length).toBeGreaterThanOrEqual(2);
    expect(project!.submission).toBeNull();
  });

  it('speichert Zwischenstände und gibt sie zurück', async () => {
    await saveProjectDraft(userId, 'begruessung-und-altersrechner', [
      { path: 'main.py', content: '# mein Zwischenstand' },
    ]);

    const project = await getProjectView(userId, 'begruessung-und-altersrechner');
    expect(project!.files[0]?.content).toBe('# mein Zwischenstand');
    expect(project!.submission?.status).toBe('IN_PROGRESS');
  });

  it('nimmt ein Projekt erst mit erfüllten Meilensteinen und Reflexion ab', async () => {
    const tests = await getProjectTests('begruessung-und-altersrechner');
    const alleBestanden = tests.map((t) => ({ id: t.id, passed: true }));

    const ohneReflexion = await submitProject({
      userId,
      projectSlug: 'begruessung-und-altersrechner',
      files: [{ path: 'main.py', content: 'print("x")' }],
      testResults: alleBestanden,
    });

    if ('error' in ohneReflexion) throw new Error(ohneReflexion.error);
    expect(ohneReflexion.status).toBe('SUBMITTED');
    expect(ohneReflexion.message).toContain('Reflexion');

    const mitReflexion = await submitProject({
      userId,
      projectSlug: 'begruessung-und-altersrechner',
      files: [{ path: 'main.py', content: 'print("x")' }],
      testResults: alleBestanden,
      reflection:
        'Schwierig war für mich die Umwandlung der Eingabe. Ich habe sie mit print(type(...)) geprüft.',
    });

    if ('error' in mitReflexion) throw new Error(mitReflexion.error);
    expect(mitReflexion.status).toBe('ACCEPTED');
    expect(mitReflexion.milestonesDone).toBe(mitReflexion.milestonesTotal);

    const gespeichert = await prisma.projectSubmission.findFirstOrThrow({ where: { userId } });
    expect(gespeichert.status).toBe('ACCEPTED');
    expect(gespeichert.submittedAt).not.toBeNull();
  });

  it('meldet teilweise erfüllte Meilensteine als überarbeitungsbedürftig', async () => {
    const tests = await getProjectTests('tarifrechner');
    const teilweise = tests.map((t, index) => ({ id: t.id, passed: index === 0 }));

    const result = await submitProject({
      userId,
      projectSlug: 'tarifrechner',
      files: [{ path: 'main.py', content: 'print("x")' }],
      testResults: teilweise,
    });

    if ('error' in result) throw new Error(result.error);
    expect(['NEEDS_REVISION', 'IN_PROGRESS']).toContain(result.status);
    expect(result.milestonesDone).toBeLessThan(result.milestonesTotal);
    expect(result.milestoneResults.some((m) => !m.done)).toBe(true);
  });

  it('nimmt eine Abnahme nicht wieder weg, wenn ein späterer Lauf scheitert', async () => {
    const tests = await getProjectTests('tarifrechner');
    const abgabe = (passed: boolean, code: string) =>
      submitProject({
        userId,
        projectSlug: 'tarifrechner',
        files: [{ path: 'main.py', content: code }],
        testResults: tests.map((t) => ({ id: t.id, passed })),
        reflection: 'Ich habe die Grenzen zuerst auf Papier geschrieben und dann der Reihe nach.',
      });

    await abgabe(true, 'print("gut")');
    const danach = await abgabe(false, 'print("kaputt")');

    // Dieser Lauf sagt ehrlich, was er gefunden hat ...
    if ('error' in danach) throw new Error(danach.error);
    expect(danach.milestonesDone).toBe(0);
    // ... und der Stand bleibt, mit dem neuen Code.
    const view = await getProjectView(userId, 'tarifrechner');
    expect(view!.submission?.status).toBe('ACCEPTED');
    expect(view!.submission?.milestonesDone).toBe(view!.milestones.length);
    expect(view!.submission?.submittedAt).not.toBeNull();
    expect(view!.files[0]?.content).toBe('print("kaputt")');
  });

  it('lehnt ein unbekanntes Projekt ab', async () => {
    const result = await submitProject({
      userId,
      projectSlug: 'gibt-es-nicht',
      files: [],
      testResults: [],
    });
    expect('error' in result).toBe(true);
  });
});

describe('Projekte aus dem Betrieb', () => {
  const slugs = BETRIEBS_AUFTRAEGE.map((auftrag) => auftrag.slug);

  async function schliesseModulAb(modul: string): Promise<void> {
    const lektionen = await prisma.lesson.findMany({
      where: { module: { slug: modul } },
      select: { id: true },
    });
    await prisma.lessonProgress.createMany({
      data: lektionen.map(({ id }) => ({ userId, lessonId: id, state: 'COMPLETED' as const })),
    });
  }

  it('stehen nach den freien Projekten, in Kursreihenfolge', async () => {
    const projekte = await listProjects(userId);
    expect(projekte.slice(-4).map((projekt) => projekt.slug)).toEqual(slugs);
    expect((await listBetriebsProjekte(userId)).map((projekt) => projekt.slug)).toEqual(slugs);
  });

  it('empfiehlt genau eines, passend zum Gelernten', async () => {
    const empfohlen = async () =>
      (await listBetriebsProjekte(userId)).filter((p) => p.empfohlen).map((p) => p.slug);

    expect(await empfohlen()).toEqual(['materialliste']);
    await schliesseModulAb('funktionen');
    expect(await empfohlen()).toEqual(['angebotsrechner']);
    await saveProjectDraft(userId, 'stundenzettel', [{ path: 'main.py', content: '# los' }]);
    expect(await empfohlen()).toEqual(['stundenzettel']);
  });

  it('nennt den Stand in Worten', async () => {
    const [erstes] = await listBetriebsProjekte(userId);
    expect(erstes?.angabe).toBe('Braucht: Listen und Tupel · etwa 40 Minuten');

    const tests = await getProjectTests('materialliste');
    await submitProject({
      userId,
      projectSlug: 'materialliste',
      files: [{ path: 'main.py', content: 'x' }],
      testResults: tests.map((t, index) => ({ id: t.id, passed: index < 2 })),
    });
    const [begonnen] = await listBetriebsProjekte(userId);
    expect(begonnen).toMatchObject({ zustand: 'begonnen', angabe: '2 von 4 Meilensteinen' });
  });

  it('bringt den Auftrag und die Prüfungen auf die Projektseite', async () => {
    const projekt = await getProjectView(userId, 'angebotsrechner');
    expect(projekt?.auftrag?.von).toBe('storz');
    // Ohne die Prüfung gälte der sichtbare Test beim Ausprobieren immer als bestanden.
    expect(projekt?.tests.filter((t) => t.assertion).length).toBe(3);
    expect((await getProjectView(userId, 'tarifrechner'))?.auftrag).toBeNull();
  });

  it('führt nach dem letzten Projekt zum ersten offenen zurück', async () => {
    expect((await naechstesProjekt(userId, 'materialliste'))?.slug).toBe('stundenzettel');
    expect((await naechstesProjekt(userId, 'rechnungslauf'))?.slug).toBe(
      'begruessung-und-altersrechner',
    );
  });

  it('wird am Ende des passenden Moduls genannt und vorher nicht', async () => {
    const lektionen = await prisma.lesson.findMany({
      where: { module: { slug: 'funktionen' } },
      orderBy: { order: 'asc' },
      select: { slug: true },
    });
    const kurs = await prisma.course.findFirstOrThrow({ select: { id: true } });
    await prisma.learningPath.create({
      data: {
        userId,
        courseId: kurs.id,
        title: 'Testpfad',
        rationale: 'Für diesen Test.',
        lessonSlugs: lektionen.map((lektion) => lektion.slug),
      },
    });
    const erste = await getLessonView(userId, lektionen[0]!.slug);
    const letzte = await getLessonView(userId, lektionen.at(-1)!.slug);
    expect(erste?.moduleProject).toBeNull();
    expect(letzte?.moduleProject?.slug).toBe('angebotsrechner');
  });
});
