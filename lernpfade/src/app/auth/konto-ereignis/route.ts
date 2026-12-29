import { NextResponse, type NextRequest } from 'next/server';
import { ereignisSchluessel, hubKonto } from '@/server/konto/einstellungen';
import { verarbeiteKontoEreignis } from '@/server/konto/konto-ereignis';
import { protokoll } from '@/server/konto/protokoll';
import { sperreEintragen } from '@/server/konto/sperrliste';
import { SIGNATUR_KOPF } from '@/server/konto/zentral-ereignis';
import { datenbank } from '@/server/organisation/datenbank';
import { beendeMitgliedschaften } from '@/server/organisation/dienst';

/**
 * Ereignisse des gemeinsamen Kontos im Hub (E05B): Ändert jemand das
 * Passwort, wird jemand gesperrt, deaktiviert oder gelöscht, schickt ZITADEL
 * das Ereignis signiert hierher. Der Hub vermerkt die Person mit dem
 * Zeitpunkt; jede Hub-Sitzung, die vorher begann, gilt danach nicht mehr
 * (`src/server/konto/sperrliste.ts`). Ist das Konto gelöscht, enden dazu alle
 * Mitgliedschaften der Person (`beendeMitgliedschaften`).
 *
 * Ohne Anmeldung im Hub oder ohne `AUTH_EREIGNIS_SCHLUESSEL` gibt es die
 * Route nicht (404). Ohne Datenbank lässt sich nichts vermerken (503).
 */
export const dynamic = 'force-dynamic';

const KOPF = { 'Cache-Control': 'no-store' };

export async function POST(request: NextRequest): Promise<NextResponse> {
  const schluessel = hubKonto() ? ereignisSchluessel() : null;
  if (!schluessel) return new NextResponse('Nicht gefunden.', { status: 404, headers: KOPF });

  const db = datenbank();
  if (!db) {
    protokoll('hub-konto-ereignis', 'error', 'Konto-Ereignis ohne Datenbank des Hubs');
    return NextResponse.json({ error: 'temporarily_unavailable' }, { status: 503, headers: KOPF });
  }

  const antwort = await verarbeiteKontoEreignis(
    {
      contentType: request.headers.get('content-type'),
      signatur: request.headers.get(SIGNATUR_KOPF),
      inhalt: await request.text(),
    },
    schluessel,
    {
      sperren: (sub, vor) => sperreEintragen(db, sub, vor),
      mitgliedschaftenBeenden: (sub) => beendeMitgliedschaften(db, sub),
    },
  );
  return 'error' in antwort
    ? NextResponse.json({ error: antwort.error }, { status: antwort.status, headers: KOPF })
    : new NextResponse(null, { status: antwort.status, headers: KOPF });
}
