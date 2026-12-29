import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import {
  veroeffentlichteAufgabe,
  veroeffentlichteLektion,
  veroeffentlichtesModul,
} from '@/server/content/publication';
import { auftraegeMitStand } from '@/server/services/auftrag-service';
import { AppHeader } from '@/components/app/app-header';
import { standInWorten } from '@/components/auftraege/auftrags-karte';
import { BuehnenSymbol } from '@/components/lernbuehne/buehnen-symbole';
import { lektionsStand } from '@/components/pfad/modul-weg';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { ButtonLink, Card, EmptyState, ProgressBar, SeitenTitel } from '@/components/ui/primitives';
import { AUFTRAGS_STIL, kurzTitel, nachThemenfeld } from '@/domain/design/themenfelder';
import { describeMastery, type MasteryBand } from '@/domain/mastery/mastery';
import { modulStand } from '@/lib/learning-stage';

export const metadata: Metadata = {
  title: 'Fortschritt',
  alternates: { canonical: '/fortschritt' },
};

/** Stufen der Kompetenz, die sicherste zuerst. */
const BAENDER: { id: MasteryBand; punktzahl: number }[] = [
  { id: 'durable', punktzahl: 95 },
  { id: 'solid', punktzahl: 85 },
  { id: 'usable', punktzahl: 70 },
  { id: 'building', punktzahl: 40 },
  { id: 'new', punktzahl: 0 },
];

/**
 * Bänder statt Zahlen (pythonpfad/docs/LERNMODELL.md §2.5) — der Kompetenzwert wird nie
 * als Prozentzahl mit Nachkommastelle angezeigt, nur als Band mit Bedeutung
 * und nächstem Schritt. Keine Rangliste, keine künstliche Dringlichkeit.
 */
export default async function FortschrittPage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const [mastery, dueReviews, completedLessons, totalLessons, module, { auftraege }] =
    await Promise.all([
      prisma.conceptMastery.findMany({
        where: { userId: user.id },
        include: { concept: true },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.reviewQueueItem.count({
        // Gleicher Filter wie in `getNextStep()` und im Wiederholungscenter,
        // damit die angezeigte Zahl zu dem passt, was dort tatsächlich
        // erscheint (Codex-Review auf PR #29).
        where: {
          userId: user.id,
          completedAt: null,
          dueAt: { lte: new Date() },
          exercise: veroeffentlichteAufgabe,
        },
      }),
      // Zähler und Nenner müssen denselben Bestand meinen: Wird ein Modul
      // zurückgezogen, verschwinden seine Lektionen aus der Gesamtzahl — dann
      // dürfen bereits abgeschlossene Lektionen daraus auch nicht mehr
      // mitgezählt werden, sonst steht dort "5 von 4" (Codex-Review auf PR #29).
      prisma.lessonProgress.count({
        where: { userId: user.id, state: 'COMPLETED', lesson: veroeffentlichteLektion },
      }),
      prisma.lesson.count({ where: veroeffentlichteLektion }),
      prisma.courseModule.findMany({
        where: veroeffentlichtesModul,
        orderBy: { order: 'asc' },
        select: {
          slug: true,
          title: true,
          lessons: {
            where: { status: 'PUBLISHED' },
            select: { progress: { where: { userId: user.id }, select: { state: true } } },
          },
        },
      }),
      auftraegeMitStand(user.id),
    ]);

  const zeichen = module.map((modul) => ({
    ...modul,
    ...modulStand(modul.lessons.map(lektionsStand)),
  }));
  const gesammelt = zeichen.filter((modul) => modul.zustand === 'fertig').length;
  const nachBand = BAENDER.map((band) => ({
    ...band,
    konzepte: mastery.filter((m) => describeMastery(m.masteryScore).band === band.id),
  })).filter((band) => band.konzepte.length > 0);

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel
          etikett="Fortschritt"
          beschreibung="Was du geschafft hast und was schon sitzt. Orientierung, keine Prüfung."
        >
          Wie es steht
        </SeitenTitel>

        <Card className="mb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold">Lektionen abgeschlossen</p>
            <p className="font-mono text-sm text-[var(--fg-muted)]">
              {completedLessons} von {totalLessons}
            </p>
          </div>
          <div className="mt-2">
            <ProgressBar
              value={completedLessons}
              max={Math.max(totalLessons, 1)}
              label={`${completedLessons} von ${totalLessons} Lektionen abgeschlossen`}
            />
          </div>
          {dueReviews > 0 ? (
            <p className="mt-4 text-sm">
              <span className="font-semibold text-[var(--signal-schrift)]">
                {dueReviews} fällige Wiederholung{dueReviews === 1 ? '' : 'en'}
              </span>{' '}
              warten — Festigen geht vor Erweitern.
            </p>
          ) : null}
        </Card>

        <section aria-labelledby="zeichen" className="mb-12">
          <h2 id="zeichen" className="text-2xl font-bold tracking-tight">
            Deine Zeichen
          </h2>
          <p className="mt-1 text-[var(--fg-muted)]">
            Jedes Modul hat ein Zeichen. Es wird voll, sobald alle Lektionen darin fertig sind.{' '}
            {gesammelt} von {zeichen.length} hast du schon.
          </p>
          <div className="mt-6 space-y-7">
            {nachThemenfeld(zeichen, (modul) => modul.slug).map(({ feld, eintraege }) => (
              <div key={feld?.id ?? 'weitere'}>
                <h3 className="text-sm font-semibold">{feld?.titel ?? 'Weitere Themen'}</h3>
                <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3">
                  {eintraege.map((modul) => (
                    <li key={modul.slug}>
                      <Link
                        href={`/lernen#modul-${modul.slug}`}
                        prefetch={false}
                        className="flex h-full flex-col items-center gap-2 rounded-[var(--radius-md)] px-1 py-3 text-center text-[var(--fg)] no-underline hover:bg-[var(--bg-sunken)]"
                      >
                        <ModulZeichen modul={modul.slug} zustand={modul.zustand} groesse="lg" />
                        <span className="text-sm font-medium leading-snug hyphens-auto">
                          {kurzTitel(modul.title)}
                        </span>
                        <span className="text-xs text-[var(--fg-muted)]">
                          {modul.zustand === 'fertig'
                            ? 'Fertig'
                            : `${modul.fertig} von ${modul.gesamt} Lektionen`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="auftraege"
          style={AUFTRAGS_STIL as CSSProperties}
          className="lp-stage mb-12"
        >
          <h2 id="auftraege" className="text-2xl font-bold tracking-tight">
            Deine Aufträge
          </h2>
          <p className="mt-1 text-[var(--fg-muted)]">
            {auftraege.filter(({ stand }) => stand.zustand === 'fertig').length} von{' '}
            {auftraege.length} hast du für den Betrieb erledigt.
          </p>
          <ul className="lp-stage-rows mt-3">
            {auftraege.map(({ auftrag, stand }) => (
              <li key={auftrag.slug}>
                <Link
                  href={`/auftraege/${auftrag.slug}/1`}
                  prefetch={false}
                  className="lp-stage-row"
                >
                  <span aria-hidden="true" data-zustand={stand.zustand} className="lp-stage-mark">
                    {stand.zustand === 'fertig' ? (
                      <BuehnenSymbol name="haken" groesse={14} strich={3} />
                    ) : null}
                  </span>
                  <span className="lp-stage-row-title">{auftrag.titel}</span>{' '}
                  <span className="lp-stage-row-note">{standInWorten(auftrag, stand)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="konzepte">
          <h2 id="konzepte" className="text-2xl font-bold tracking-tight">
            Was schon sitzt
          </h2>
          {mastery.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Noch keine Übung"
                description="Sobald du die ersten Aufgaben löst, siehst du hier, welche Begriffe schon sitzen."
                action={<ButtonLink href="/pfad">Zum Lernpfad</ButtonLink>}
              />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {nachBand.map((band) => {
                const beschreibung = describeMastery(band.punktzahl);
                return (
                  <Card key={band.id}>
                    <h3 className="text-lg font-semibold">{beschreibung.label}</h3>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">{beschreibung.nextStep}</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {band.konzepte.map((eintrag) => (
                        <li key={eintrag.id}>
                          <Link
                            href={`/glossar#${eintrag.concept.slug}`}
                            prefetch={false}
                            className="lp-stage-chip"
                          >
                            {eintrag.concept.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
