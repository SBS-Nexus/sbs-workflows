import type { Metadata } from 'next';
import { SiteHeader } from '@/components/marketing/site-header';
import { ButtonLink } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Konto gelöscht',
  robots: { index: false },
};

/** Ziel nach dem Löschen des Kontos. Ohne Sitzung erreichbar, es gibt ja keine mehr. */
export default function KontoGeloeschtPage(): React.ReactElement {
  return (
    <>
      <SiteHeader />
      <main id="hauptinhalt" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-mono text-3xl font-bold tracking-tight">Dein Konto ist gelöscht</h1>
        <p className="mt-3 text-[var(--fg-muted)]">
          Deine Lerndaten in AIPfad sind entfernt. Wenn du dich wieder anmeldest, beginnst du mit
          einem neuen, leeren Konto.
        </p>
        <div className="mt-8">
          <ButtonLink href="/">Zur Startseite</ButtonLink>
        </div>
      </main>
    </>
  );
}
