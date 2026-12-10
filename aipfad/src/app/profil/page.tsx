import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  aktiveSitzungen,
  getCurrentUser,
  SESSION_IDLE_IN_DAYS,
  zentralFrischBestaetigt,
} from '@/server/auth/session';
import { zentraleAnmeldungAktiv } from '@/server/auth/zentral';
import { prisma } from '@/server/db/prisma';
import { getEnv } from '@/server/env';
import { AppHeader } from '@/components/app/app-header';
import { RECHTLICHE_ADRESSEN } from '@/components/app/learning-legal-footer';
import { DatenHerunterladen } from '@/components/profil/daten-herunterladen';
import { KontoLoeschen } from '@/components/profil/konto-loeschen';
import { Sitzungen } from '@/components/profil/sitzungen';
import { Card } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Profil',
  alternates: { canonical: '/profil' },
};

/**
 * Profil: angemeldete Geräte (E05A), Datenauskunft (E04B) und
 * Kontolöschung (E04C).
 *
 * Auch ohne abgeschlossenen Einstieg erreichbar. Wer sich nur registriert hat,
 * hat dieselben Rechte an den eigenen Daten.
 */
export default async function ProfilPage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');

  const { passwordHash } = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  const zentral = passwordHash === null || zentraleAnmeldungAktiv();
  const loeschenMoeglich = getEnv().FEATURE_KONTO_LOESCHEN === 'an';
  const { AUDIT_RETENTION_DAYS } = getEnv();
  const sitzungen = await aktiveSitzungen(user.id);

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight">Profil</h1>
          <p className="mt-3 text-[var(--fg-muted)]">
            {user.name} · {user.email}
          </p>
        </div>

        <section aria-labelledby="sitzungen" className="space-y-4">
          <h2 id="sitzungen" className="font-mono text-xl font-bold tracking-tight">
            Angemeldete Geräte
          </h2>
          <Card>
            <Sitzungen sitzungen={sitzungen} ruhetage={SESSION_IDLE_IN_DAYS} />
          </Card>
        </section>

        <section aria-labelledby="daten" className="space-y-4">
          <h2 id="daten" className="font-mono text-xl font-bold tracking-tight">
            Deine Daten
          </h2>
          <Card className="space-y-4">
            <p>
              Lade alles herunter, was AIPfad zu deinem Konto speichert: deine Angaben, deinen
              Fortschritt, deine Antworten und deinen Wiederholungsplan. Du bekommst eine
              JSON-Datei.
            </p>
            <DatenHerunterladen />
          </Card>
        </section>

        <section aria-labelledby="loeschen" className="space-y-4">
          <h2 id="loeschen" className="font-mono text-xl font-bold tracking-tight">
            Konto löschen
          </h2>
          <Card emphasis="danger" className="space-y-4">
            {loeschenMoeglich ? (
              <>
                <p>
                  Gelöscht werden dein Konto in AIPfad und alle Lerndaten darin. Das lässt sich
                  nicht rückgängig machen.
                </p>
                <p className="text-sm text-[var(--fg-muted)]">
                  Im Protokoll bleibt {AUDIT_RETENTION_DAYS} Tage lang stehen, dass ein Konto mit
                  deiner internen Kennung gelöscht wurde, ohne Namen und E-Mail-Adresse.
                  {zentral
                    ? ' Dein Lernpfade-Konto und deine Daten in den anderen Lernpfaden bleiben bestehen.'
                    : null}
                </p>
                <KontoLoeschen
                  zentral={zentral ? { bestaetigt: await zentralFrischBestaetigt() } : null}
                />
              </>
            ) : (
              <p>
                Schreib uns, wenn du dein Konto löschen möchtest. Die Adresse steht in den{' '}
                <a
                  href={RECHTLICHE_ADRESSEN.datenschutz}
                  className="font-medium text-signal-600 underline underline-offset-4 dark:text-signal-300"
                >
                  Datenschutzhinweisen
                </a>
                .
              </p>
            )}
          </Card>
        </section>
      </main>
    </>
  );
}
