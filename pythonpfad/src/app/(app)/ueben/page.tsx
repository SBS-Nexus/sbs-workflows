import type { Metadata } from 'next';
import { requirePageUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { getPublicExercise } from '@/server/services/exercise-service';
import { PracticeRunner } from './practice-runner';
import { EmptyState, ButtonLink, SectionHeading } from '@/components/ui/primitives';
import { PageHero } from '@/components/ui/page-hero';
import { ProgressRing } from '@/components/ui/progress-ring';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { describeMastery } from '@/domain/mastery/mastery';
import { IllustrationSchleifen } from '@/components/ui/illustration';

export const metadata: Metadata = { title: 'Üben' };

/**
 * Übungsmodus.
 *
 * Anders als der Lernpfad geht es hier nicht um neuen Stoff, sondern um gezielte
 * Arbeit an den Konzepten mit dem niedrigsten Stand. Ausgewählt werden Aufgaben
 * aus Lektionen, die bereits begonnen wurden – niemand soll hier auf Stoff
 * stoßen, der noch nicht eingeführt wurde.
 */
export default async function PracticePage(): Promise<React.ReactElement> {
  const user = await requirePageUser();

  const weakest = await prisma.conceptMastery.findMany({
    where: { userId: user.id, masteryScore: { lt: 80 } },
    include: { concept: { select: { id: true, slug: true, name: true } } },
    orderBy: { masteryScore: 'asc' },
    take: 3,
  });

  if (weakest.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <PageHero
          theme={moduleTheme(1)}
          icon="ueben"
          title="Üben"
          description="Gezielte Arbeit an den Konzepten, die bei dir gerade am wenigsten gefestigt sind."
          className="mb-6"
        />
        <EmptyState
          illustration={<IllustrationSchleifen />}
          title="Noch keine Übungsvorschläge"
          description="Der Übungsmodus stellt Aufgaben zu den Konzepten zusammen, die bei dir noch wackeln. Dafür braucht er ein paar bearbeitete Aufgaben aus dem Lernpfad."
          action={<ButtonLink href="/lernen">Zum Lernpfad</ButtonLink>}
        />
      </div>
    );
  }

  const startedLessonIds = (
    await prisma.lessonProgress.findMany({
      where: { userId: user.id },
      select: { lessonId: true },
    })
  ).map((p) => p.lessonId);

  const candidates = await prisma.exercise.findMany({
    where: {
      status: 'PUBLISHED',
      lessonId: { in: startedLessonIds },
      concepts: { some: { conceptId: { in: weakest.map((m) => m.conceptId) } } },
    },
    select: { slug: true },
    take: 8,
  });

  const exercises = [];
  for (const candidate of candidates) {
    const view = await getPublicExercise(user.id, candidate.slug);
    if (view) exercises.push(view);
  }

  /*
   * Die Bereichsfarbe gilt für die ganze Seite, nicht nur für den Kopf. Ohne
   * sie erbt alles darunter die allgemeine Akzentfarbe – der Kopf wäre in der
   * Bereichsfarbe und die Überschrift zwei Zentimeter darunter blau. Von hier
   * aus greifen Abschnittsüberschriften, Symbolkacheln und Hervorhebungen auf
   * `--akzent` zu.
   */
  return (
    <div
      style={themeStyle(moduleTheme(1))}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6"
    >
      <PageHero
        theme={moduleTheme(1)}
        icon="ueben"
        title="Üben"
        description="Gezielte Arbeit an den Konzepten, die bei dir gerade am wenigsten gefestigt sind. Es kommt nichts vor, das du noch nicht in einer Lektion gesehen hast."
      />

      <section aria-labelledby="schwerpunkte">
        <SectionHeading id="schwerpunkte" emoji="aufgabe">
          Aktuelle Schwerpunkte
        </SectionHeading>
        <ul className="grid gap-3 sm:grid-cols-3">
          {weakest.map((entry, index) => {
            const description = describeMastery(entry.masteryScore);
            return (
              <li
                key={entry.id}
                style={{ ...themeStyle(moduleTheme(index)), animationDelay: `${index * 70}ms` }}
                className="card-accent hover-lift hover-glow animate-in overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-5"
              >
                <div className="flex items-center gap-4">
                  <ProgressRing value={entry.masteryScore} label={entry.concept.name} />
                  <div className="min-w-0">
                    <p className="font-bold tracking-tight">{entry.concept.name}</p>
                    <p className="mt-0.5 text-sm text-[var(--text-muted)]">{description.label}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm">{description.nextStep}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {exercises.length > 0 ? (
        <PracticeRunner exercises={exercises} />
      ) : (
        <EmptyState
          illustration={<IllustrationSchleifen />}
          title="Keine passenden Übungsaufgaben gefunden"
          description="Arbeite zunächst eine weitere Lektion durch. Danach stehen hier Aufgaben zu deinen Schwerpunkten bereit."
          action={<ButtonLink href="/lernen">Zum Lernpfad</ButtonLink>}
        />
      )}
    </div>
  );
}
