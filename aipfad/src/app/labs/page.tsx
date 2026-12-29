import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { listLabsWithStatus } from '@/server/services/lab-service';
import { AppHeader } from '@/components/app/app-header';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { Badge, CardLink, SeitenTitel } from '@/components/ui/primitives';
import { feldStil, MODUL_VON_LAB, nachThemenfeld } from '@/domain/design/themenfelder';

export const metadata: Metadata = { title: 'Labs', alternates: { canonical: '/labs' } };

/**
 * Labs nach Themenfeldern. Jede Karte trägt das Zeichen ihres Moduls: Das sagt
 * mehr als die technische Lab-Art, die hier früher stand und bei acht Labs
 * nicht zum Inhalt passte.
 */
export default async function LabsPage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const labs = await listLabsWithStatus(user.id);
  const fertig = labs.filter((lab) => lab.completed).length;

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <SeitenTitel
          etikett="Labs"
          beschreibung="Hier drehst du selbst an den Reglern. Alles läuft in der App, ohne Anfrage an einen KI-Anbieter."
        >
          Ausprobieren statt nur lesen
        </SeitenTitel>
        <p className="-mt-4 mb-10 text-sm font-semibold">
          {fertig} von {labs.length} Labs geschafft
        </p>

        <div className="space-y-12">
          {nachThemenfeld(labs, (lab) => MODUL_VON_LAB[lab.slug]).map(({ feld, eintraege }) => (
            <section
              key={feld?.id ?? 'weitere'}
              aria-labelledby={`feld-${feld?.id ?? 'weitere'}`}
              style={(feld ? feldStil(feld) : {}) as CSSProperties}
            >
              <h2
                id={`feld-${feld?.id ?? 'weitere'}`}
                className="mb-4 text-2xl font-bold tracking-tight text-[var(--akzent,var(--fg))]"
              >
                {feld?.titel ?? 'Weitere Labs'}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {eintraege.map((lab) => (
                  <CardLink key={lab.slug} href={`/labs/${lab.slug}`} className="h-full">
                    <div className="flex items-start gap-4">
                      <ModulZeichen
                        modul={MODUL_VON_LAB[lab.slug] ?? ''}
                        zustand={lab.completed ? 'fertig' : 'begonnen'}
                      />
                      <div className="min-w-0">
                        <p className="text-lg font-semibold leading-snug">{lab.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--fg-muted)]">
                          <span>etwa {lab.estimatedMinutes} Min.</span>
                          {lab.completed ? <Badge tone="success">Abgeschlossen</Badge> : null}
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-[var(--fg-muted)]">{lab.summary}</p>
                  </CardLink>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
