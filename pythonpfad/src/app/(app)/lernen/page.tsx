import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requirePageUser } from '@/server/auth/session';
import { getDashboardData } from '@/server/services/progress-service';
import { listBetriebsProjekte } from '@/server/services/betrieb-service';
import { getMotivationSummary } from '@/server/services/motivation-service';
import { BetriebsKarte } from '@/components/projekte/betrieb';
import { LearningRhythm } from '@/components/motivation/learning-rhythm';
import { ModulWeg } from '@/components/lernbuehne/modul-weg';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { lernZustand } from '@/lib/learning-stage';
import { prisma } from '@/server/db/prisma';
import { ButtonLink, Callout, Card, EmptyState, ProgressBar } from '@/components/ui/primitives';
import { IllustrationSequence } from '@/components/ui/illustration';

export const metadata: Metadata = { title: 'Mein Lernpfad' };

export default async function LearningPathPage({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string | string[] }>;
}): Promise<React.ReactElement> {
  const user = await requirePageUser();
  if (!user.onboardingCompleted) redirect('/onboarding');

  const [data, motivation, betrieb] = await Promise.all([
    getDashboardData(user.id),
    getMotivationSummary(user.id),
    listBetriebsProjekte(user.id),
  ]);
  const passend = betrieb.find((projekt) => projekt.empfohlen);

  if (data.lessons.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <EmptyState
          illustration={<IllustrationSequence />}
          title="Noch kein Lernpfad vorhanden"
          description="Die Einstufung stellt deinen persönlichen Pfad zusammen. Sie dauert nur wenige Minuten."
          action={<ButtonLink href="/einstufung">Zur Einstufung</ButtonLink>}
        />
      </div>
    );
  }

  // Lektionen nach Modul gruppieren, damit die Struktur sichtbar bleibt.
  const modules = await prisma.courseModule.findMany({
    where: { status: 'PUBLISHED' },
    include: { lessons: { where: { status: 'PUBLISHED' }, orderBy: { order: 'asc' } } },
    orderBy: { order: 'asc' },
  });

  const stateBySlug = new Map(data.lessons.map((l) => [l.slug, l.state]));
  const completed = data.totals.lessonsCompleted;

  const pfadModule = modules
    .map((mod) => ({
      slug: mod.slug,
      titel: mod.title,
      text: mod.summary,
      order: mod.order,
      stil: themeStyle(moduleTheme(mod.order)),
      lektionen: mod.lessons
        .filter((lesson) => stateBySlug.has(lesson.slug))
        .map((lesson) => ({
          slug: lesson.slug,
          titel: lesson.title,
          href: `/lernen/${lesson.slug}`,
          minuten: lesson.estimatedMinutes,
          zustand: lernZustand(stateBySlug.get(lesson.slug)),
        })),
    }))
    .filter((mod) => mod.lektionen.length > 0);

  // Offen steht das Modul, zu dem ein Verweis führt (`?modul=…`), sonst das
  // erste, in dem noch etwas zu tun ist.
  const { modul: gewuenscht } = await searchParams;
  const naechstes = pfadModule.find((mod) => mod.lektionen.some((l) => l.zustand !== 'fertig'));
  const aktuell = pfadModule.find((mod) => mod.slug === gewuenscht) ?? naechstes;

  const wiederholen = data.nextStep.kind === 'review';
  // Die Empfehlung beim Namen nennen: „Nächste Lektion beginnen“ sagt nicht, welche.
  const empfohlen = pfadModule
    .flatMap((mod) => mod.lektionen.map((lektion) => ({ mod, lektion })))
    .find(({ lektion }) => lektion.href === data.nextStep.href);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight">{data.path?.title ?? 'Mein Lernpfad'}</h1>
      {data.path?.rationale ? (
        <p className="mt-2 text-[var(--text-muted)]">{data.path.rationale}</p>
      ) : null}

      {/* Genau eine Empfehlung, was jetzt dran ist. */}
      <Card className="mt-6" emphasis="accent">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {!empfohlen ? (
            <span
              aria-hidden="true"
              className="flex size-18 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--accent)] text-[var(--accent)] sm:size-20"
            >
              <Icon name={wiederholen ? 'wiederholen' : 'projekte'} size={36} />
            </span>
          ) : (
            <ModulZeichen
              modul={empfohlen.mod.slug}
              order={empfohlen.mod.order}
              zustand="begonnen"
              groesse="lg"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--accent)]">Nächster Schritt</p>
            <p className="mt-0.5 text-xl font-bold leading-snug tracking-tight">
              {empfohlen ? empfohlen.lektion.titel : data.nextStep.label}
            </p>
            {empfohlen ? (
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                {empfohlen.mod.titel} · etwa {empfohlen.lektion.minuten} Minuten
              </p>
            ) : null}
          </div>
          <ButtonLink href={data.nextStep.href} size="lg">
            {wiederholen
              ? 'Wiederholen'
              : empfohlen?.lektion.zustand === 'begonnen'
                ? 'Weiterlernen'
                : empfohlen
                  ? 'Lektion starten'
                  : 'Öffnen'}
            <Icon name="vor" size={18} />
          </ButtonLink>
        </div>
      </Card>

      <div className="mt-6 space-y-2">
        <ProgressBar
          value={completed}
          max={data.lessons.length}
          label={`Lernpfad: ${completed} von ${data.lessons.length} Lektionen abgeschlossen`}
        />
        <p className="text-sm text-[var(--text-muted)]">
          {completed} von {data.lessons.length} Lektionen abgeschlossen
        </p>
      </div>

      {data.dueReviews > 0 && !wiederholen ? (
        <Callout tone="info" title="Wiederholungen stehen an" className="mt-6">
          {data.dueReviews === 1
            ? 'Eine Aufgabe ist heute zur Wiederholung fällig.'
            : `${data.dueReviews} Aufgaben sind heute zur Wiederholung fällig.`}{' '}
          <Link href="/wiederholen" className="font-medium underline">
            Zum Wiederholungscenter
          </Link>
        </Callout>
      ) : null}

      <section aria-labelledby="module" className="mt-10">
        <h2 id="module" className="mb-3 text-xl font-bold tracking-tight">
          Deine Module
        </h2>
        <ModulWeg
          module={pfadModule}
          aktuell={aktuell?.slug}
          zeichen={(slug, zustand) => (
            <ModulZeichen
              modul={slug}
              order={pfadModule.find((mod) => mod.slug === slug)?.order ?? 0}
              zustand={zustand}
            />
          )}
        />
      </section>

      {passend ? (
        <section aria-labelledby="aus-dem-betrieb" className="mt-12">
          <h2 id="aus-dem-betrieb" className="text-xl font-bold tracking-tight">
            Aus dem Betrieb
          </h2>
          <p className="mb-4 mt-1 text-sm text-[var(--text-muted)]">
            Ein Projekt, das zu deinem Stand passt. Jemand braucht dein Programm wirklich.
          </p>
          <BetriebsKarte projekt={passend} />
          <ButtonLink href="/projekte" variant="ghost" className="mt-3">
            Alle Projekte
            <Icon name="vor" size={18} />
          </ButtonLink>
        </section>
      ) : null}

      <div className="mt-10">
        <LearningRhythm rhythm={motivation.rhythm} variant="compact" />
      </div>
    </div>
  );
}
