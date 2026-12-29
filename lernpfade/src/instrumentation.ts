/**
 * Instrumentierung des Servers. E6.3: Serverfehler gehen an den
 * Fehlerbericht (docs/learning-fehlerbericht/). E7.3b: Beim Start beginnt
 * der stündliche Blick auf die Testphasen (src/server/abrechnung/zeitplan.ts).
 * E05B: dazu das stündliche Löschen abgelaufener Sperrvermerke
 * (src/server/konto/vermerk-zeitplan.ts). Dazu das stündliche Löschen von
 * Einträgen im Prüfprotokoll nach 365 Tagen (src/server/organisation/protokollfrist.ts)
 * und das Aufräumen erledigter Einladungen (src/server/organisation/einladungsfrist.ts).
 * Alle sechs Stunden holt der Abgleich mit dem gemeinsamen Konto verpasste
 * Löschungen nach: für Mitgliedschaften (src/server/konto/konto-abgleich.ts)
 * und für die Konten in den drei Apps (src/server/konto/app-abgleich.ts).
 */
export { onRequestError } from '@/server/fehlerbericht/anfragefehler';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { starteTestphaseLauf } = await import('@/server/abrechnung/zeitplan');
  starteTestphaseLauf();
  const { starteVermerkLauf } = await import('@/server/konto/vermerk-zeitplan');
  starteVermerkLauf();
  const { starteProtokollLauf } = await import('@/server/organisation/protokollfrist');
  starteProtokollLauf();
  const { starteEinladungsLauf } = await import('@/server/organisation/einladungsfrist');
  starteEinladungsLauf();
  const { sendeFehler } = await import('@/server/fehlerbericht/fehlerbericht-server');
  const { starteKontoAbgleich } = await import('@/server/konto/konto-abgleich');
  starteKontoAbgleich(sendeFehler);
  const { starteAppAbgleich } = await import('@/server/konto/app-abgleich');
  starteAppAbgleich(sendeFehler);
}
