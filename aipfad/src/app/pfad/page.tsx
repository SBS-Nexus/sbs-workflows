import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { getOrCreatePath, getNextStep, pfadModuleFuer } from '@/server/services/path-service';
import { aendereLernziel } from '@/server/actions/pfad-actions';
import { bandZuPunktzahl, pfadBegruendung } from '@/domain/placement/placement';
import { LERNZIELE, LERNZIEL_BEZEICHNUNG } from '@/domain/path/lernziel';
import { AppHeader } from '@/components/app/app-header';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  inputClass,
  ProgressBar,
  SectionHeading,
} from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Dein Lernpfad',
  alternates: { canonical: '/pfad' },
};

/**
 * Geführter Pfad: die Module, die das Lernziel vorsieht, mit Fortschritt je
 * Lektion, plus ein hervorgehobener "nächster Schritt" (fällige Wiederholung
 * → begonnene Lektion → nächste offene Lektion im Pfad). Module außerhalb
 * des Pfads stehen darunter als „Weitere Module“ und bleiben offen.
 *
 * Die Begründung wird aus Ziel und Einstufung neu gebildet, nicht aus dem
 * gespeicherten Text: Der stammt bei älteren Konten noch aus der Zeit, als
 * jeder Pfad alle Module enthielt.
 */
export default async function PathPage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const path = await getOrCreatePath(user.id);
  const nextStep = await getNextStep(user.id);
  const { ziel, slugs, punktzahl } = await pfadModuleFuer(user.id);
  const begruendung = pfadBegruendung(punktzahl === null ? null : bandZuPunktzahl(punktzahl), ziel);

  // Auch der Kurs selbst muss veröffentlicht sein — bislang wurde nur nach
  // seiner Kennung gesucht (Codex-Review auf PR #29).
  const course = await prisma.course.findFirst({
    where: { id: path.courseId, status: 'PUBLISHED' },
    include: {
      modules: {
        where: { status: 'PUBLISHED' },
        orderBy: { order: 'asc' },
        include: {
          lessons: {
            where: { status: 'PUBLISHED' },
            orderBy: { order: 'asc' },
            include: { progress: { where: { userId: user.id } } },
          },
        },
      },
    },
  });

  const alleModule = course?.modules ?? [];
  const pfadModule = alleModule.filter((m) => slugs.includes(m.slug));
  const weitereModule = alleModule.filter((m) => !slugs.includes(m.slug));
  const abgeschlossen = (lesson: (typeof alleModule)[number]['lessons'][number]): boolean =>
    lesson.progress[0]?.state === 'COMPLETED';

  const totalLessons = pfadModule.flatMap((m) => m.lessons).length;
  const completedLessons = pfadModule.flatMap((m) => m.lessons).filter(abgeschlossen).length;
  const weitereOffen = weitereModule.flatMap((m) => m.lessons).some((l) => !abgeschlossen(l));

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SectionHeading eyebrow="Dein Pfad" description={begruendung}>
          {path.title}
        </SectionHeading>

        <div className="mb-8 space-y-2">
          <ProgressBar
            value={completedLessons}
            max={Math.max(totalLessons, 1)}
            label={`${completedLessons} von ${totalLessons} Lektionen abgeschlossen`}
          />
          <p className="text-sm text-[var(--fg-muted)]">
            {completedLessons} von {totalLessons} Lektionen abgeschlossen
          </p>
        </div>

        <details className="mb-8 rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-3">
          <summary className="cursor-pointer text-sm">
            <span className="text-[var(--fg-muted)]">Dein Ziel: </span>
            <span className="font-semibold">{LERNZIEL_BEZEICHNUNG[ziel]}</span>
            <span className="text-[var(--fg-muted)]"> · ändern</span>
          </summary>
          <form action={aendereLernziel} className="mt-4 space-y-3">
            <label htmlFor="lernziel" className="block text-sm font-semibold">
              Wofür möchtest du AIPfad vor allem nutzen?
            </label>
            <p id="lernziel-hinweis" className="text-sm text-[var(--fg-muted)]">
              Das Ziel bestimmt, welche Module dein Pfad enthält. Dein Fortschritt bleibt erhalten.
            </p>
            <select
              id="lernziel"
              name="learningGoal"
              defaultValue={ziel}
              aria-describedby="lernziel-hinweis"
              className={inputClass}
            >
              {LERNZIELE.map((wert) => (
                <option key={wert} value={wert}>
                  {LERNZIEL_BEZEICHNUNG[wert]}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm">
              Ziel übernehmen
            </Button>
          </form>
        </details>

        {nextStep.kind === 'review' ? (
          <Card className="mb-8" emphasis="accent">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-signal-600 dark:text-signal-300">
              Nächster Schritt
            </p>
            <p className="mt-2 font-semibold">
              {nextStep.reviewCount} fällige Wiederholung{nextStep.reviewCount === 1 ? '' : 'en'}
            </p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Festigen geht vor Erweitern — diese Aufgaben zuerst.
            </p>
            <ButtonLink href="/wiederholen" className="mt-4">
              Jetzt wiederholen
            </ButtonLink>
          </Card>
        ) : nextStep.kind === 'lesson' && nextStep.lessonSlug ? (
          <Card className="mb-8" emphasis="accent">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-signal-600 dark:text-signal-300">
              Nächster Schritt
            </p>
            <ButtonLink href={`/lektion/${nextStep.lessonSlug}/${nextStep.step}`} className="mt-3">
              Weiterlernen
            </ButtonLink>
          </Card>
        ) : weitereOffen ? (
          <Card className="mb-8">
            <p className="font-semibold">Dein Pfad ist abgeschlossen.</p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Unter „Weitere Module“ kannst du tiefer einsteigen, oder du wiederholst gezielt
              einzelne Konzepte.
            </p>
          </Card>
        ) : (
          <Card className="mb-8">
            <p className="font-semibold">Alle Lektionen dieser Ausbaustufe abgeschlossen.</p>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Schau in der Bibliothek vorbei oder wiederhole gezielt einzelne Konzepte.
            </p>
          </Card>
        )}

        <ModulListe module={pfadModule} />

        {weitereModule.length > 0 ? (
          <section aria-labelledby="weitere-module" className="mt-12">
            <h2 id="weitere-module" className="font-mono text-xl font-bold tracking-tight">
              Weitere Module
            </h2>
            <p className="mb-6 mt-1 text-sm text-[var(--fg-muted)]">
              Nicht Teil deines Pfads und trotzdem jederzeit offen, etwa wenn du doch mit Terminal
              und Git arbeiten möchtest.
            </p>
            <ModulListe module={weitereModule} />
          </section>
        ) : null}
      </main>
    </>
  );
}

type ModulMitLektionen = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  lessons: {
    id: string;
    slug: string;
    title: string;
    progress: { state: string }[];
  }[];
};

function ModulListe({ module }: { module: ModulMitLektionen[] }): React.ReactElement {
  return (
    <div className="space-y-6">
      {module.map((mod) => {
        const moduleCompleted = mod.lessons.filter(
          (l) => l.progress[0]?.state === 'COMPLETED',
        ).length;
        return (
          <Card key={mod.id} as="section" aria-labelledby={`modul-${mod.slug}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`modul-${mod.slug}`} className="font-mono text-lg font-bold tracking-tight">
                {mod.title}
              </h3>
              <Badge tone="neutral">
                {moduleCompleted}/{mod.lessons.length}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">{mod.summary}</p>
            <ul className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {mod.lessons.map((lesson) => {
                const state = lesson.progress[0]?.state ?? 'NOT_STARTED';
                return (
                  <li key={lesson.id} className="flex items-center justify-between gap-3 py-3">
                    <Link
                      href={`/lektion/${lesson.slug}/1`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {lesson.title}
                    </Link>
                    <Badge
                      tone={
                        state === 'COMPLETED'
                          ? 'success'
                          : state === 'IN_PROGRESS'
                            ? 'in-progress'
                            : 'neutral'
                      }
                    >
                      {state === 'COMPLETED'
                        ? 'Abgeschlossen'
                        : state === 'IN_PROGRESS'
                          ? 'Begonnen'
                          : 'Offen'}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
