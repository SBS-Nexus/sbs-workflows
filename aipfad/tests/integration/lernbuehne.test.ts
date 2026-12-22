import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { hashPassword } from '@/server/auth/password';
import {
  beispielSchonGesehen,
  bestandeneAufgaben,
  startLesson,
} from '@/server/services/lesson-service';
import { getNextStep, modulStand, naechsteLektion } from '@/server/services/path-service';

/**
 * Was die Lernbühne je Person abfragt: Haken in der Schrittleiste, schon
 * aufgedeckte Beispiele, der Stand eines Moduls und die Lektion danach.
 */
describe('Abfragen der Lernbühne', () => {
  const email = 'lernbuehne@integrationtest.local';
  const fremd = 'lernbuehne-fremd@integrationtest.local';
  let userId: string;
  let fremdId: string;

  async function konto(adresse: string): Promise<string> {
    const user = await prisma.user.create({
      data: {
        email: adresse,
        name: 'Lernbühne',
        passwordHash: await hashPassword('ein-testpasswort-123'),
        learningGoal: 'GENERAL',
      },
    });
    return user.id;
  }

  async function lektion(slug: string) {
    return prisma.lesson.findUniqueOrThrow({
      where: { slug },
      include: { module: true, exercises: { orderBy: { order: 'asc' } } },
    });
  }

  async function abschliessen(wer: string, ...slugs: string[]): Promise<void> {
    for (const slug of slugs) {
      const { id: lessonId } = await lektion(slug);
      const stand = { state: 'COMPLETED', completedAt: new Date() } as const;
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: wer, lessonId } },
        create: { userId: wer, lessonId, ...stand },
        update: stand,
      });
    }
  }

  async function aufraeumen(): Promise<void> {
    await prisma.user.deleteMany({ where: { email: { in: [email, fremd] } } });
  }

  beforeEach(async () => {
    await aufraeumen();
    userId = await konto(email);
    fremdId = await konto(fremd);
  });
  afterEach(aufraeumen);

  it('hakt nur eigene, bestandene Aufgaben dieser Lektion ab', async () => {
    const orte = await lektion('die-drei-orte');
    const andere = await lektion('commit-schreiben');
    const [erste, zweite] = orte.exercises;
    const fremdeAufgabe = andere.exercises[0];
    if (!erste || !zweite || !fremdeAufgabe) throw new Error('Testfixtur: Aufgaben fehlen.');

    const versuch = (wer: string, exerciseId: string, result: 'PASSED' | 'FAILED') =>
      prisma.attempt.create({
        data: { userId: wer, exerciseId, result, submittedAnswer: {} },
      });
    await versuch(userId, erste.id, 'FAILED');
    await versuch(userId, erste.id, 'PASSED');
    await versuch(userId, erste.id, 'PASSED');
    await versuch(userId, zweite.id, 'FAILED');
    await versuch(userId, fremdeAufgabe.id, 'PASSED');
    await versuch(fremdId, zweite.id, 'PASSED');

    expect([...(await bestandeneAufgaben(userId, orte.id))]).toEqual([erste.id]);
  });

  it('zeigt ein Beispiel erst nach dem ersten Besuch ganz', async () => {
    const { id } = await lektion('die-drei-orte');
    expect(await beispielSchonGesehen(userId, id)).toBe(false);
    await startLesson(userId, id, 1);
    expect(await beispielSchonGesehen(userId, id)).toBe(false);
    await startLesson(userId, id, 2);
    expect(await beispielSchonGesehen(userId, id)).toBe(true);
    expect(await beispielSchonGesehen(fremdId, id)).toBe(false);

    await abschliessen(fremdId, 'die-drei-orte');
    expect(await beispielSchonGesehen(fremdId, id)).toBe(true);
  });

  it('zählt den Stand eines Moduls je Person', async () => {
    const { module } = await lektion('was-ist-aipfad');
    await abschliessen(userId, 'was-ist-aipfad', 'was-kann-ai', 'tokens-und-tokenisierung');
    await startLesson(userId, (await lektion('wie-fortschritt-gemessen-wird')).id, 1);

    expect(await modulStand(userId, module.id)).toEqual({ fertig: 2, gesamt: 3 });
    expect(await modulStand(fremdId, module.id)).toEqual({ fertig: 0, gesamt: 3 });
  });

  it('bietet die nächste offene Lektion an, erst im Modul, dann im eigenen Pfad', async () => {
    const erste = await lektion('was-ist-aipfad');
    expect((await naechsteLektion(userId, erste))?.slug).toBe('was-kann-ai');

    // Fertiges wird übersprungen.
    await abschliessen(userId, 'was-kann-ai');
    expect((await naechsteLektion(userId, erste))?.slug).toBe('wie-fortschritt-gemessen-wird');

    // „Technischer Arbeitsplatz“ käme als Nächstes, gehört aber nicht zum
    // allgemeinen Ziel. Mit dem Ziel Entwicklung schon.
    const letzte = await lektion('wie-fortschritt-gemessen-wird');
    expect(await naechsteLektion(userId, letzte)).toMatchObject({
      slug: 'tokens-und-tokenisierung',
      module: { slug: 'llm-grundlagen' },
    });
    await prisma.user.update({ where: { id: userId }, data: { learningGoal: 'DEVELOPER' } });
    expect((await naechsteLektion(userId, letzte))?.slug).toBe('pfade-und-ordner');
  });

  it('bleibt auch in einem Modul außerhalb des Pfads erst einmal dort', async () => {
    const orte = await lektion('die-drei-orte');
    expect((await naechsteLektion(userId, orte))?.slug).toBe('commit-schreiben');
    const ende = await lektion('merge-konflikte');
    expect((await naechsteLektion(userId, ende))?.slug).toBe('vektoren-und-embeddings');
  });

  it('nennt auf der Startkarte Modul, Schritt und Lernziel', async () => {
    const orte = await lektion('die-drei-orte');
    await startLesson(userId, orte.id, 3);
    expect(await getNextStep(userId)).toEqual({
      kind: 'lesson',
      lessonSlug: 'die-drei-orte',
      lessonTitle: orte.title,
      step: 3,
      stepCount: 5,
      estimatedMinutes: orte.estimatedMinutes,
      objective: orte.learningObjectives[0],
      module: { slug: 'git-grundlagen', title: orte.module.title },
    });
  });
});
