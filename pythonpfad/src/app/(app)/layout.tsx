import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { AppNav } from '@/components/navigation/app-nav';
import { AppearanceSync } from '@/components/navigation/appearance-sync';
import { TastenkuerzelProvider } from '@/components/navigation/tastenkuerzel';
import { ToastProvider } from '@/components/ui/toast';
import { FeatureProvider } from '@/components/config/feature-context';
import { allFlags } from '@/server/feature-flags';
import type { Metadata } from 'next';

/**
 * Kein Eintrag in Suchmaschinen für den angemeldeten Bereich.
 *
 * `robots.txt` bittet Krabbler bereits, hier nicht hineinzugehen. Diese Angabe
 * wirkt eine Stufe später und schärfer: Sie steht in der Seite selbst und gilt
 * auch dann, wenn ein Krabbler über einen geteilten Verweis hereinkommt, ohne
 * vorher `robots.txt` gelesen zu haben. Zwei unabhängige Wege, weil ein
 * versehentlich indizierter Lernstand nicht zurückzuholen wäre.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Rahmen für alle angemeldeten Bereiche.
 *
 * Die Prüfung auf eine Sitzung passiert hier zentral. Die Middleware davor
 * schützt zusätzlich, verlässt sich aber bewusst nicht allein darauf: Die
 * eigentliche Berechtigung wird immer dort geprüft, wo die Daten gelesen werden.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');

  const dueReviews = await prisma.reviewQueueItem.count({
    where: { userId: user.id, dueAt: { lte: new Date() } },
  });

  // Die Schalter stehen in Umgebungsvariablen und ändern sich nur beim
  // Neustart. Sie hier einmal je Seitenaufruf zu lesen, kostet nichts.
  const flags = Object.fromEntries(allFlags().map((flag) => [flag.key, flag.enabled]));

  return (
    <FeatureProvider flags={flags}>
      <ToastProvider>
        <TastenkuerzelProvider>
          <AppearanceSync theme={user.theme} reduceMotion={user.reduceMotion} />
          <div className="flex min-h-dvh flex-col">
            <AppNav userName={user.name} isAdmin={user.role === 'ADMIN'} dueReviews={dueReviews} />
            {/* Unten Platz lassen, damit die mobile Navigationsleiste nichts verdeckt. */}
            <main id="hauptinhalt" className="flex-1 pb-16 sm:pb-0">
              {children}
            </main>
          </div>
        </TastenkuerzelProvider>
      </ToastProvider>
    </FeatureProvider>
  );
}
