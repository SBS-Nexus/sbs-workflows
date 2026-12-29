import { execSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import './setup';
import { prisma } from '@/server/db/prisma';
import { course } from '@/content/course';
import { courseSchema } from '@/domain/content/schema';

/**
 * Der Seed muss eine geänderte Reihenfolge auf eine bestehende Datenbank
 * übertragen können. Beim Ausrollen von LP-12 (02.12.2026) scheiterte er an
 * `course_modules_courseId_order_key`, weil das eingeschobene Modul den Platz
 * eines bestehenden belegen sollte. Die CI seedet sonst nur leere oder
 * unveränderte Datenbanken und hätte das nie gesehen.
 */

const projectRoot = path.resolve(import.meta.dirname, '..', '..');
const inhalt = courseSchema.parse(course);

function seeden(): void {
  execSync('npx tsx prisma/seed.ts', {
    cwd: projectRoot,
    env: { ...process.env, SEED_DEMO_USERS: 'false' },
    stdio: 'pipe',
  });
}

async function modulReihenfolge(): Promise<string[]> {
  const zeilen = await prisma.courseModule.findMany({
    where: { course: { slug: inhalt.slug } },
    orderBy: { order: 'asc' },
    select: { slug: true },
  });
  return zeilen.map((m) => m.slug);
}

describe('Seed mit geänderter Reihenfolge', () => {
  it('überträgt ein eingeschobenes Modul und vertauschte Lektionen auf eine bestehende Datenbank', async () => {
    const kurs = await prisma.course.findUniqueOrThrow({ where: { slug: inhalt.slug } });
    const ziel = inhalt.modules.map((m) => m.slug);
    expect(await modulReihenfolge()).toEqual(ziel);

    // Zustand vor LP-12 nachbauen: „ki-verantwortung“ steht am Ende, alle
    // folgenden Module eine Position weiter vorn. Erst parken, dann setzen,
    // damit die Eindeutigkeit der Positionen auch hier hält.
    const alt = ziel.filter((s) => s !== 'ki-verantwortung').concat('ki-verantwortung');
    await prisma.courseModule.updateMany({
      where: { courseId: kurs.id },
      data: { order: { increment: 1000 } },
    });
    for (const [position, slug] of alt.entries()) {
      await prisma.courseModule.update({ where: { slug }, data: { order: position } });
    }
    // Und zwei Lektionen eines Moduls vertauschen.
    const [erste, zweite] = inhalt.modules[0]!.lessons;
    await prisma.lesson.update({ where: { slug: erste!.slug }, data: { order: 1000 } });
    await prisma.lesson.update({ where: { slug: zweite!.slug }, data: { order: 0 } });
    await prisma.lesson.update({ where: { slug: erste!.slug }, data: { order: 1 } });
    expect(await modulReihenfolge()).toEqual(alt);

    seeden();

    expect(await modulReihenfolge()).toEqual(ziel);
    const positionen = await prisma.courseModule.findMany({
      where: { courseId: kurs.id },
      orderBy: { order: 'asc' },
      select: { order: true },
    });
    expect(positionen.map((p) => p.order)).toEqual(ziel.map((_, i) => i));
    const lektionen = await prisma.lesson.findMany({
      where: { module: { slug: inhalt.modules[0]!.slug } },
      orderBy: { order: 'asc' },
      select: { slug: true, order: true },
    });
    expect(lektionen.map((l) => l.slug)).toEqual(inhalt.modules[0]!.lessons.map((l) => l.slug));
    expect(lektionen.map((l) => l.order)).toEqual(inhalt.modules[0]!.lessons.map((_, i) => i));
  }, 180_000);

  it('bleibt bei wiederholtem Lauf ohne Änderung stabil', async () => {
    seeden();
    expect(await modulReihenfolge()).toEqual(inhalt.modules.map((m) => m.slug));
  }, 180_000);
});
