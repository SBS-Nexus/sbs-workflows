import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { getCurrentUser } from '@/server/auth/session';
import {
  beispielSchonGesehen,
  bestandeneAufgaben,
  checkLessonCompletion,
  getLessonBySlug,
  startLesson,
  type LessonWithRelations,
} from '@/server/services/lesson-service';
import { getPublicExercise, getRevealedHints } from '@/server/services/exercise-service';
import { modulStand, naechsteLektion } from '@/server/services/path-service';
import { listLabTitles } from '@/server/services/lab-service';
import { auftragZurLektion } from '@/server/services/auftrag-service';
import { AppHeader } from '@/components/app/app-header';
import { standInWorten } from '@/components/auftraege/auftrags-karte';
import { ExerciseRunner } from '@/components/exercise/exercise-runner';
import { AufdeckListe } from '@/components/lernbuehne/aufdeck-liste';
import { BuehnenKopf } from '@/components/lernbuehne/buehnen-kopf';
import { SchrittLeiste } from '@/components/lernbuehne/schritt-leiste';
import { KleinesModell } from '@/components/lektion/modelle/kleines-modell';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { ButtonLink, Callout, CardLink } from '@/components/ui/primitives';
import { workedExampleSchema } from '@/domain/content/schema';
import { labsVonModul, modulStil } from '@/domain/design/themenfelder';
import { modellVonLektion } from '@/domain/lektion/modelle';
import { lernSchritte } from '@/lib/learning-stage';

const commonMistakeSchema = z.object({ mistake: z.string(), why: z.string(), fix: z.string() });
const commonMistakesSchema = z.array(commonMistakeSchema);

const ABSCHNITT = 'lp-stage-h';

interface LessonStepPageProps {
  params: Promise<{ slug: string; schritt: string }>;
}

export async function generateMetadata({ params }: LessonStepPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await getLessonBySlug(slug);
  return { title: lesson?.title ?? 'Lektion' };
}

/**
 * Eine Lektion auf der Lernbühne (docs/LERNERLEBNIS.md): Kopf in der Farbe des
 * Themenfelds, benannte Schritte, darunter genau ein Schritt mit genau einer
 * hervorgehobenen Handlung.
 */
export default async function LessonStepPage({
  params,
}: LessonStepPageProps): Promise<React.ReactElement> {
  const { slug, schritt } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const lesson = await getLessonBySlug(slug);
  if (!lesson) notFound();

  const step = Number.parseInt(schritt, 10);
  const exerciseCount = lesson.exercises.length;
  // Schritt 1: Idee, Schritt 2: Beispiel, Schritte 3..(2+n): Aufgaben, letzter Schritt: Rückblick.
  const totalSteps = exerciseCount + 3;
  if (!Number.isInteger(step) || step < 1 || step > totalSteps) notFound();

  // Vor `startLesson()`: Der Aufruf trägt den heutigen Schritt schon ein.
  const beispielOffen = step === 2 && (await beispielSchonGesehen(user.id, lesson.id));
  await startLesson(user.id, lesson.id, step);

  const bestanden = await bestandeneAufgaben(user.id, lesson.id);
  const schritte = lernSchritte(
    lesson.exercises.map((aufgabe) => ({ bestanden: bestanden.has(aufgabe.id) })),
  );
  const stepUrl = (target: number): string => `/lektion/${slug}/${target}`;

  // Solange auf der Seite selbst noch etwas zu tun ist, tritt „Weiter“ zurück.
  const nochZuTun =
    (step === 2 && !beispielOffen) ||
    (step > 2 && step < totalSteps && !schritte[step - 1]?.bestanden);

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" style={modulStil(lesson.module.slug) as CSSProperties}>
        <BuehnenKopf
          zeichen={<ModulZeichen modul={lesson.module.slug} />}
          ort={{
            name: lesson.module.title,
            href: `/lernen#modul-${lesson.module.slug}`,
          }}
          titel={lesson.title}
          stil={modulStil(lesson.module.slug)}
        >
          <p className="lp-stage-count">
            Schritt {step} von {totalSteps}
            <span className="lp-stage-only-narrow"> · {schritte[step - 1]?.name}</span>
            {step === 1 ? ` · etwa ${lesson.estimatedMinutes} Minuten` : null}
          </p>
          <SchrittLeiste schritte={schritte} aktuell={step} adresse={stepUrl} />
        </BuehnenKopf>

        <div className="lp-stage-body">
          {step === 1 ? <IdeeSchritt lesson={lesson} /> : null}
          {step === 2 ? <BeispielSchritt lesson={lesson} offen={beispielOffen} /> : null}
          {step > 2 && step <= exerciseCount + 2 ? (
            <AufgabenSchritt exerciseId={lesson.exercises[step - 3]?.id} userId={user.id} />
          ) : null}
          {step === totalSteps ? (
            <RueckblickSchritt
              lesson={lesson}
              userId={user.id}
              offeneAufgaben={schritte.flatMap((s, i) =>
                s.nummer !== undefined && !s.bestanden
                  ? [{ name: s.name, href: stepUrl(i + 1) }]
                  : [],
              )}
            />
          ) : null}

          <nav aria-label="Zwischen den Schritten" className="lp-stage-nav mt-10">
            {step > 1 ? (
              <ButtonLink href={stepUrl(step - 1)} variant="ghost">
                <Icon name="arrowLeft" size={18} />
                Zurück
              </ButtonLink>
            ) : (
              <span />
            )}
            {step < totalSteps ? (
              <ButtonLink href={stepUrl(step + 1)} variant={nochZuTun ? 'secondary' : 'primary'}>
                Weiter
                <Icon name="arrowRight" size={18} />
              </ButtonLink>
            ) : (
              <ButtonLink href="/pfad" variant="secondary">
                Zum Pfad
              </ButtonLink>
            )}
          </nav>
        </div>
      </main>
    </>
  );
}

/** Erst die Frage aus dem Alltag, dann das Bild dazu, dann was man mitnimmt. */
function IdeeSchritt({ lesson }: { lesson: LessonWithRelations }): React.ReactElement {
  const modell = modellVonLektion(lesson.slug);
  return (
    <div className="space-y-8">
      <section aria-labelledby="alltag">
        <h2 id="alltag" className={ABSCHNITT}>
          Aus dem Alltag
        </h2>
        <p className="mt-2 text-lg leading-relaxed">{lesson.everydayProblem}</p>
      </section>

      <section aria-labelledby="modell" className="lp-stage-idea">
        <h2 id="modell" className={`flex items-center gap-2 ${ABSCHNITT}`}>
          <Icon name="lightbulb" size={22} className="text-[var(--akzent)]" />
          So kannst du es dir vorstellen
        </h2>
        <p className="mt-2 leading-relaxed">{lesson.mentalModel}</p>
      </section>

      {modell ? <KleinesModell name={modell} /> : null}

      <section aria-labelledby="danach">
        <h2 id="danach" className={ABSCHNITT}>
          Das nimmst du mit
        </h2>
        <ul className="mt-3 space-y-2.5">
          {lesson.learningObjectives.map((objective, index) => (
            <li key={index} className="flex gap-3">
              <Icon
                name="check"
                size={20}
                strokeWidth={2.5}
                className="mt-0.5 shrink-0 text-[var(--akzent)]"
              />
              <span>{objective}</span>
            </li>
          ))}
        </ul>
      </section>

      {lesson.concepts.length > 0 ? (
        <section aria-labelledby="begriffe">
          <h2 id="begriffe" className={ABSCHNITT}>
            Begriffe in dieser Lektion
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {lesson.concepts.map(({ concept }) => (
              <li key={concept.slug}>
                <Link href={`/glossar#${concept.slug}`} prefetch={false} className="lp-stage-chip">
                  {concept.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function BeispielSchritt({
  lesson,
  offen,
}: {
  lesson: LessonWithRelations;
  offen: boolean;
}): React.ReactElement {
  const example = workedExampleSchema.parse(lesson.workedExample);
  return (
    <section aria-labelledby="beispiel">
      <h2 id="beispiel" className={ABSCHNITT}>
        Einmal ganz durchgespielt
      </h2>
      <p className="mb-6 mt-2 text-lg leading-relaxed">{example.summary}</p>
      <AufdeckListe
        eintraege={example.annotations.map((schritt) => schritt.text)}
        ergebnis={
          <>
            <p className="flex items-center gap-2 font-semibold text-[var(--akzent)]">
              <Icon name="flag" size={18} />
              Ergebnis
            </p>
            <p className="mt-1.5 whitespace-pre-line">{example.outcome}</p>
          </>
        }
        offen={offen}
      />
    </section>
  );
}

async function AufgabenSchritt({
  exerciseId,
  userId,
}: {
  exerciseId?: string;
  userId: string;
}): Promise<React.ReactElement> {
  if (!exerciseId) notFound();
  const exercise = await getPublicExerciseById(exerciseId);
  if (!exercise) notFound();
  // Schon freigegebene Hinweise mitgeben, damit die Leiter nach einem
  // Seitenneuladen dort weitermacht, wo sie stand (Codex-Review auf PR #29).
  const revealedHints = await getRevealedHints(userId, exercise.slug);
  return (
    <ExerciseRunner
      // Jede Aufgabe beginnt frisch: Ohne Schlüssel behielte die Komponente
      // beim Wechsel über die Schrittleiste die Antwort der vorigen Aufgabe.
      key={exercise.slug}
      exercise={exercise}
      initialRevealedHints={revealedHints}
      seiteAuffrischen
    />
  );
}

async function getPublicExerciseById(id: string): ReturnType<typeof getPublicExercise> {
  // getPublicExercise arbeitet über den Slug; Lektionsschritte kennen nur die
  // ID aus der bereits geladenen Lektion. Ein zweiter kleiner Umweg über den
  // Slug hält exercise-service.ts als einzige Quelle für "was ist öffentlich
  // sichtbar" statt die Logik hier zu verdoppeln.
  const { prisma } = await import('@/server/db/prisma');
  const exercise = await prisma.exercise.findUnique({ where: { id }, select: { slug: true } });
  if (!exercise) return null;
  return getPublicExercise(exercise.slug);
}

async function RueckblickSchritt({
  lesson,
  userId,
  offeneAufgaben,
}: {
  lesson: LessonWithRelations;
  userId: string;
  offeneAufgaben: { name: string; href: string }[];
}): Promise<React.ReactElement> {
  const mistakes = commonMistakesSchema.parse(lesson.commonMistakes);
  // Zuerst abschließen, dann zählen: Der Stand des Moduls soll diese Lektion
  // schon enthalten.
  const completion = await checkLessonCompletion(userId, lesson.id);
  const [stand, naechste, labs, auftrag] = await Promise.all([
    modulStand(userId, lesson.module.id),
    naechsteLektion(userId, lesson),
    listLabTitles(labsVonModul(lesson.module.slug)),
    auftragZurLektion(userId, lesson.slug),
  ]);
  const modulFertig = stand.fertig === stand.gesamt;

  return (
    <div className="space-y-8">
      {completion.completed ? (
        <section aria-labelledby="abschluss" className="lp-stage-finish">
          <ModulZeichen
            modul={lesson.module.slug}
            zustand={modulFertig ? 'fertig' : 'begonnen'}
            groesse="lg"
            className="lp-stage-stamp"
          />
          <h2 id="abschluss" className="mt-4 text-2xl font-bold tracking-tight">
            Lektion abgeschlossen
          </h2>
          <p className="mt-1.5 max-w-md">
            {completion.totalExercises === 1
              ? 'Die eine Aufgabe wurde bestanden.'
              : `Alle ${completion.totalExercises} Aufgaben wurden mindestens einmal bestanden.`}
          </p>
          <p className="mt-3 text-sm font-semibold text-[var(--akzent)]">
            {modulFertig
              ? `Das Modul „${lesson.module.title}“ ist komplett. Sein Zeichen gehört jetzt dir.`
              : `${stand.fertig} von ${stand.gesamt} Lektionen in diesem Modul`}
          </p>
        </section>
      ) : (
        <Callout
          tone="info"
          title={completion.frueherAbgeschlossen ? 'Hier gibt es Neues' : 'Noch nicht ganz'}
        >
          {completion.frueherAbgeschlossen ? (
            <p>
              Du hast diese Lektion schon abgeschlossen, und das bleibt so. Inzwischen sind Aufgaben
              dazugekommen: {completion.passedExercises} von {completion.totalExercises} hast du
              bestanden.
            </p>
          ) : (
            <p>
              {completion.passedExercises} von {completion.totalExercises} Aufgaben bestanden. Eine
              Lektion gilt erst als abgeschlossen, wenn jede Aufgabe mindestens einmal bestanden
              wurde — Durchklicken allein genügt nicht.
            </p>
          )}
          <ul className="mt-3 flex flex-wrap gap-2">
            {offeneAufgaben.map((aufgabe) => (
              <li key={aufgabe.href}>
                <Link href={aufgabe.href} prefetch={false} className="lp-stage-chip">
                  {aufgabe.name} öffnen
                </Link>
              </li>
            ))}
          </ul>
        </Callout>
      )}

      <section aria-labelledby="stolperstellen">
        <h2 id="stolperstellen" className={ABSCHNITT}>
          Typische Stolperstellen
        </h2>
        <ul className="mt-3 space-y-3">
          {mistakes.map((mistake, index) => (
            <li key={index} className="lp-stage-panel">
              <p className="font-semibold">{mistake.mistake}</p>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">{mistake.why}</p>
              <p className="mt-2 flex gap-2 text-sm">
                <Icon
                  name="arrowRight"
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--akzent)]"
                />
                <span>
                  <strong>Besser:</strong> {mistake.fix}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fragen">
        <h2 id="fragen" className={ABSCHNITT}>
          Fragen zum Mitnehmen
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          {lesson.reflectionPrompts.map((prompt, index) => (
            <li key={index}>{prompt}</li>
          ))}
        </ul>
      </section>

      {naechste || labs.length > 0 || auftrag ? (
        <section aria-labelledby="anschluss">
          <h2 id="anschluss" className={ABSCHNITT}>
            Wie es von hier aus geht
          </h2>
          <div className="mt-3 grid gap-3">
            {naechste ? (
              <CardLink
                href={`/lektion/${naechste.slug}/1`}
                emphasis={
                  completion.completed || completion.frueherAbgeschlossen ? 'accent' : 'none'
                }
              >
                <span className="flex items-center gap-4">
                  <ModulZeichen modul={naechste.module.slug} zustand="begonnen" />
                  <span className="min-w-0">
                    <span className="block text-sm text-[var(--fg-muted)]">
                      {naechste.module.slug === lesson.module.slug
                        ? 'Nächste Lektion'
                        : `Nächstes Modul: ${naechste.module.title}`}
                    </span>
                    <span className="block text-lg font-semibold">{naechste.title}</span>
                    <span className="block text-sm text-[var(--fg-muted)]">
                      etwa {naechste.estimatedMinutes} Minuten
                    </span>
                  </span>
                </span>
              </CardLink>
            ) : null}
            {labs.map((lab) => (
              <CardLink key={lab.slug} href={`/labs/${lab.slug}`}>
                <span className="flex items-center gap-4">
                  <span className="flex size-13 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--akzent)] text-[var(--akzent)]">
                    <Icon name="flask" size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-[var(--fg-muted)]">
                      Zum Ausprobieren im Lab
                    </span>
                    <span className="block text-lg font-semibold">{lab.title}</span>
                    <span className="block text-sm text-[var(--fg-muted)]">
                      etwa {lab.estimatedMinutes} Minuten
                    </span>
                  </span>
                </span>
              </CardLink>
            ))}
            {auftrag ? (
              <CardLink href={`/auftraege/${auftrag.auftrag.slug}/1`}>
                <span className="flex items-center gap-4">
                  <span className="flex size-13 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--akzent)] text-[var(--akzent)]">
                    <Icon name="clipboard" size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-[var(--fg-muted)]">
                      Ein Auftrag, der das braucht
                    </span>
                    <span className="block text-lg font-semibold">{auftrag.auftrag.titel}</span>
                    <span className="block text-sm text-[var(--fg-muted)]">
                      {standInWorten(auftrag.auftrag, auftrag.stand)}
                    </span>
                  </span>
                </span>
              </CardLink>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
