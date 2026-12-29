import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { MODUL_VON_LAB, modulStil } from '@/domain/design/themenfelder';
import { getCurrentUser } from '@/server/auth/session';
import { veroeffentlichtesModul } from '@/server/content/publication';
import { prisma } from '@/server/db/prisma';
import { getLabBySlug, LabNotFoundError } from '@/server/services/lab-service';
import { getPublicExercise, getRevealedHints } from '@/server/services/exercise-service';
import { AppHeader } from '@/components/app/app-header';
import { BuehnenKopf } from '@/components/lernbuehne/buehnen-kopf';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { Callout } from '@/components/ui/primitives';
import { LabRunner } from '@/components/labs/lab-runner';
import { ExerciseRunner } from '@/components/exercise/exercise-runner';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { promptRepairConfigSchema } from '@/domain/labs/prompt-repair-config';
import { toWerkzeugLaborClientConfig } from '@/domain/labs/werkzeugschleife-config';
import { toHttpApiClientConfig } from '@/domain/labs/http-api-config';
import { toKiApiClientConfig } from '@/domain/labs/ki-api-config';
import { toMlModellClientConfig } from '@/domain/labs/ml-modell-config';
import { toModellWerkstattClientConfig } from '@/domain/labs/modell-werkstatt-config';

interface LabPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: LabPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const lab = await getLabBySlug(slug);
    return { title: lab.title };
  } catch {
    return { title: 'Lab' };
  }
}

export default async function LabPage({ params }: LabPageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  let lab;
  try {
    lab = await getLabBySlug(slug);
  } catch (error) {
    if (error instanceof LabNotFoundError) notFound();
    throw error;
  }

  const modulSlug = MODUL_VON_LAB[lab.slug];
  const modul = modulSlug
    ? await prisma.courseModule.findFirst({
        where: { slug: modulSlug, ...veroeffentlichtesModul },
        select: { slug: true, title: true },
      })
    : null;

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt">
        <BuehnenKopf
          zeichen={<ModulZeichen modul={modul?.slug ?? ''} />}
          ort={
            modul
              ? { name: modul.title, href: `/lernen#modul-${modul.slug}` }
              : { name: 'Labs', href: '/labs' }
          }
          titel={lab.title}
          stil={modulStil(modul?.slug ?? '')}
        >
          <p className="mt-4 text-lg leading-relaxed">{lab.summary}</p>
          <p className="mt-2 text-sm">Lab · etwa {lab.estimatedMinutes} Minuten</p>
        </BuehnenKopf>

        <div className="lp-stage-body">
          <Callout tone="info" title="Anleitung" className="mb-6">
            {lab.instructions}
          </Callout>

          {lab.kind === 'PROMPT_REPAIR' ? (
            <PromptRepairLabBody labSlug={lab.slug} config={lab.config} userId={user.id} />
          ) : (
            <LabRunner
              slug={lab.slug}
              kind={lab.kind}
              config={clientConfig(lab.kind, lab.config)}
            />
          )}
        </div>
      </main>
    </>
  );
}

/** Redaktionelle Prüfdaten (Erwartungen, Musterlösungen) bleiben am Server. */
function clientConfig(kind: string, config: unknown): unknown {
  if (kind === 'TOOL_CALLING') return toWerkzeugLaborClientConfig(config);
  if (kind === 'HTTP_API') return toHttpApiClientConfig(config);
  if (kind === 'AI_API') return toKiApiClientConfig(config);
  if (kind === 'ML_MODEL') return toMlModellClientConfig(config);
  if (kind === 'MODEL_WORKSHOP') return toModellWerkstattClientConfig(config);
  return config;
}

async function PromptRepairLabBody({
  labSlug,
  config,
  userId,
}: {
  labSlug: string;
  config: unknown;
  userId: string;
}): Promise<React.ReactElement> {
  const { relatedExerciseSlugs } = promptRepairConfigSchema.parse(config);
  const exerciseSlug = relatedExerciseSlugs[0];
  const exercise = exerciseSlug ? await getPublicExercise(exerciseSlug) : null;

  if (!exercise) {
    return (
      <Callout tone="alert" title="Übung nicht verfügbar">
        Diese Lab-Übung konnte nicht geladen werden.
      </Callout>
    );
  }

  // Inline Server Action statt eigener Datei: wird nur hier gebraucht, bindet
  // labSlug per Closure. Next.js serialisiert die Referenz und reicht sie
  // sicher an die Client Component durch (siehe ExerciseRunner.onPassedAction).
  async function completeLab(): Promise<void> {
    'use server';
    await recordLabCompletionAction(labSlug, { completedAt: new Date().toISOString() });
  }

  return (
    <div>
      <ExerciseRunner
        exercise={exercise}
        onPassedAction={completeLab}
        initialRevealedHints={await getRevealedHints(userId, exercise.slug)}
      />
    </div>
  );
}
