import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import {
  getNextStep,
  getOrCreatePath,
  pfadModuleFuer,
  type NextStep,
} from '@/server/services/path-service';
import { auftraegeMitStand } from '@/server/services/auftrag-service';
import { aendereLernziel } from '@/server/actions/pfad-actions';
import { bandZuPunktzahl, pfadErklaerung } from '@/domain/placement/placement';
import { LERNZIELE, LERNZIEL_BEZEICHNUNG } from '@/domain/path/lernziel';
import { AppHeader } from '@/components/app/app-header';
import { AuftragKarte } from '@/components/auftraege/auftrags-karte';
import { PfadWeg } from '@/components/pfad/modul-weg';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import {
  Button,
  ButtonLink,
  Card,
  inputClass,
  ProgressBar,
  SeitenTitel,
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
  const { auftraege, passend } = await auftraegeMitStand(user.id);
  const auftrag = auftraege.find((eintrag) => eintrag.auftrag.slug === passend);
  const erklaerung = pfadErklaerung(punktzahl === null ? null : bandZuPunktzahl(punktzahl), ziel);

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
            select: {
              id: true,
              slug: true,
              title: true,
              estimatedMinutes: true,
              progress: { where: { userId: user.id }, select: { state: true } },
            },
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
  // Offen steht das Modul der empfohlenen Lektion; bei fälligen Wiederholungen
  // das erste, in dem noch etwas zu tun ist.
  const aktuellesModul =
    nextStep.kind === 'lesson'
      ? nextStep.module.slug
      : pfadModule.find((m) => !m.lessons.every(abgeschlossen))?.slug;
  const weitereOffen = weitereModule.flatMap((m) => m.lessons).some((l) => !abgeschlossen(l));

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel etikett="Dein Pfad" beschreibung={erklaerung.kurz}>
          {path.title}
        </SeitenTitel>

        <Startkarte schritt={nextStep} weitereOffen={weitereOffen} />

        <div className="mb-6 space-y-2">
          <ProgressBar
            value={completedLessons}
            max={Math.max(totalLessons, 1)}
            label={`${completedLessons} von ${totalLessons} Lektionen abgeschlossen`}
          />
          <p className="text-sm text-[var(--fg-muted)]">
            {completedLessons} von {totalLessons} Lektionen abgeschlossen
          </p>
        </div>

        <details className="lp-stage-fold mb-10 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-raised)]">
          <summary className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-sm">
            <span>
              <span className="text-[var(--fg-muted)]">Dein Ziel: </span>
              <span className="font-semibold">{LERNZIEL_BEZEICHNUNG[ziel]}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-[var(--fg-muted)]">
              Ändern
              <Icon name="chevronDown" size={18} className="lp-stage-fold-arrow" />
            </span>
          </summary>
          <div className="border-t border-[var(--border)] px-4 py-4">
            <p className="text-sm text-[var(--fg-muted)]">{erklaerung.mehr}</p>
            <form action={aendereLernziel} className="mt-4 space-y-3">
              <label htmlFor="lernziel" className="block text-sm font-semibold">
                Wofür möchtest du AIPfad vor allem nutzen?
              </label>
              <p id="lernziel-hinweis" className="text-sm text-[var(--fg-muted)]">
                Das Ziel bestimmt, welche Module dein Pfad enthält. Dein Fortschritt bleibt
                erhalten.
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
          </div>
        </details>

        <section aria-labelledby="deine-module">
          <h2 id="deine-module" className="mb-3 text-xl font-bold tracking-tight">
            Deine Module
          </h2>
          <PfadWeg module={pfadModule} aktuell={aktuellesModul} />
        </section>

        {auftrag ? (
          <section aria-labelledby="aus-dem-betrieb" className="mt-12">
            <h2 id="aus-dem-betrieb" className="text-xl font-bold tracking-tight">
              Aus dem Betrieb
            </h2>
            <p className="mb-4 mt-1 text-sm text-[var(--fg-muted)]">
              Ein Auftrag, der zu deinem Stand passt. Er braucht mehrere Module zugleich.
            </p>
            <AuftragKarte auftrag={auftrag.auftrag} stand={auftrag.stand} />
            <ButtonLink href="/auftraege" variant="ghost" className="mt-3">
              Alle Aufträge
              <Icon name="arrowRight" size={18} />
            </ButtonLink>
          </section>
        ) : null}

        {weitereModule.length > 0 ? (
          <section aria-labelledby="weitere-module" className="mt-12">
            <h2 id="weitere-module" className="text-xl font-bold tracking-tight">
              Weitere Module
            </h2>
            <p className="mb-3 mt-1 text-sm text-[var(--fg-muted)]">
              Nicht Teil deines Pfads und trotzdem jederzeit offen, etwa wenn du doch mit Terminal
              und Git arbeiten möchtest.
            </p>
            <PfadWeg module={weitereModule} aktuell={aktuellesModul} verbunden={false} />
          </section>
        ) : null}
      </main>
    </>
  );
}

/** Genau eine Empfehlung, was jetzt dran ist, mit allem, was man vorher wissen will. */
function Startkarte({
  schritt,
  weitereOffen,
}: {
  schritt: NextStep;
  weitereOffen: boolean;
}): React.ReactElement {
  if (schritt.kind === 'all-done') {
    return (
      <Card className="mb-8">
        <p className="text-lg font-semibold">
          {weitereOffen
            ? 'Dein Pfad ist abgeschlossen.'
            : 'Alle Lektionen dieser Ausbaustufe abgeschlossen.'}
        </p>
        <p className="mt-1 text-[var(--fg-muted)]">
          {weitereOffen
            ? 'Unter „Weitere Module“ kannst du tiefer einsteigen, oder du wiederholst gezielt einzelne Konzepte.'
            : 'Schau in der Bibliothek vorbei oder wiederhole gezielt einzelne Konzepte.'}
        </p>
        <ButtonLink href="/auftraege" className="mt-5">
          Aufträge aus dem Betrieb
          <Icon name="arrowRight" size={18} />
        </ButtonLink>
      </Card>
    );
  }

  const review = schritt.kind === 'review';
  return (
    <Card className="mb-8" emphasis="accent">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {review ? (
          <span
            aria-hidden="true"
            className="flex size-18 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--signal-schrift)] text-[var(--signal-schrift)] sm:size-20"
          >
            <Icon name="clock" size={36} />
          </span>
        ) : (
          <ModulZeichen modul={schritt.module.slug} groesse="lg" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--signal-schrift)]">Nächster Schritt</p>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-balance">
            {review
              ? `${schritt.reviewCount} fällige Wiederholung${schritt.reviewCount === 1 ? '' : 'en'}`
              : schritt.lessonTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {review
              ? 'Festigen geht vor Erweitern — diese Aufgaben zuerst.'
              : [
                  schritt.module.title,
                  schritt.step > 1
                    ? `Schritt ${Math.min(schritt.step, schritt.stepCount)} von ${schritt.stepCount}`
                    : `etwa ${schritt.estimatedMinutes} Minuten`,
                ].join(' · ')}
          </p>
          {!review && schritt.objective ? <p className="mt-3">{schritt.objective}</p> : null}
          <ButtonLink
            href={review ? '/wiederholen' : `/lektion/${schritt.lessonSlug}/${schritt.step}`}
            size="lg"
            className="mt-5"
          >
            {review ? 'Jetzt wiederholen' : 'Weiterlernen'}
            <Icon name="arrowRight" size={20} />
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}
