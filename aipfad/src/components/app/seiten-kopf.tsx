import { getCurrentUser } from '@/server/auth/session';
import { AppHeader } from '@/components/app/app-header';
import { SiteHeader } from '@/components/marketing/site-header';

/**
 * Kopfzeile für Seiten, die mit und ohne Anmeldung offen stehen (Bibliothek,
 * Glossar, Nachschlagen, Wissenslandkarte, Setup).
 *
 * Sie zeigten früher immer den öffentlichen Kopf: Wer angemeldet war, sah dort
 * „Anmelden“ und „Kostenlos starten“ und verlor seine Navigation.
 */
export async function SeitenKopf(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  return user ? <AppHeader userName={user.name} /> : <SiteHeader />;
}
