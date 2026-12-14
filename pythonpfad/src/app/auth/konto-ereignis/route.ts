import { NextResponse, type NextRequest } from 'next/server';
import { destroyKontoSitzungen } from '@/server/auth/session';
import { zentralerZugang } from '@/server/auth/zentral';
import {
  leseKontoEreignis,
  pruefeEreignisSignatur,
  SIGNATUR_KOPF,
  UngueltigesEreignis,
} from '@/server/auth/zentral-ereignis';
import { KONTO_GELOESCHT, kontoVormerken } from '@/server/auth/zentral-loeschung';
import { neueAnfrageId, protokoll } from '@/server/auth/zentral-protokoll';
import { sendeFehler } from '@/server/fehlerbericht/fehlerbericht-server';

/**
 * Ereignisse des gemeinsamen Kontos (E05B): Ändert jemand das Passwort, wird
 * jemand gesperrt, deaktiviert oder gelöscht, schickt ZITADEL das Ereignis
 * signiert hierher, und die App beendet alle Sitzungen der Person, die vor
 * dem Ereignis entstanden sind. Wer sich danach neu anmeldet, behält die
 * neue Sitzung, auch wenn das Ereignis erst später ankommt.
 *
 * Ist das Konto gelöscht, enden alle Sitzungen, Name und Adresse werden
 * ersetzt, und die Person ist zum Löschen vorgemerkt (`zentral-loeschung.ts`).
 *
 * ZITADEL stellt jedes Ereignis genau einmal zu und wiederholt nicht. Darum
 * bleibt die Antwort schnell und hängt nur an der Datenbank. Scheitert sie,
 * ist das Ereignis verloren; das geht deshalb auch an den Fehlerbericht.
 * Dasselbe Ereignis zweimal schadet nicht.
 */
export const dynamic = 'force-dynamic';

const KOPF = { 'Cache-Control': 'no-store' };
const MAX_INHALT = 32_768;

function antwort(status: number, error?: string): NextResponse {
  return error
    ? NextResponse.json({ error }, { status, headers: KOPF })
    : new NextResponse(null, { status, headers: KOPF });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const schluessel = zentralerZugang()?.ereignisSchluessel;
  if (!schluessel) return new NextResponse('Nicht gefunden.', { status: 404, headers: KOPF });

  const requestId = neueAnfrageId(request.headers);
  if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) {
    return antwort(400, 'invalid_request');
  }
  const inhalt = await request.text();
  if (inhalt.length > MAX_INHALT) return antwort(400, 'invalid_request');

  if (!pruefeEreignisSignatur(inhalt, request.headers.get(SIGNATUR_KOPF), schluessel)) {
    protokoll.warn('Konto-Ereignis abgelehnt', { requestId, grund: 'Signatur' });
    return antwort(401, 'invalid_signature');
  }

  let ereignis: ReturnType<typeof leseKontoEreignis>;
  try {
    ereignis = leseKontoEreignis(inhalt);
  } catch (fehler) {
    if (!(fehler instanceof UngueltigesEreignis)) throw fehler;
    protokoll.warn('Konto-Ereignis abgelehnt', { requestId, grund: fehler.message });
    return antwort(400, 'invalid_request');
  }

  if (!ereignis.beendetSitzungen) {
    protokoll.info('Konto-Ereignis ohne Wirkung', { requestId, art: ereignis.art });
    return antwort(200);
  }

  let ergebnis: { sitzungen: number; vorgemerkt?: boolean };
  try {
    ergebnis =
      ereignis.art === KONTO_GELOESCHT
        ? await kontoVormerken(ereignis.sub)
        : { sitzungen: await destroyKontoSitzungen(ereignis.sub, ereignis.zeitpunkt) };
  } catch (fehler) {
    protokoll.error('Konto-Ereignis nicht verarbeitet', {
      requestId,
      art: ereignis.art,
      errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
    });
    // Ohne Warten: ZITADEL bricht nach 2 s ab.
    void sendeFehler({
      quelle: 'server',
      typ: 'KontoEreignis',
      meldung: `Konto-Ereignis nicht verarbeitet: ${ereignis.art}`,
      route: '/auth/konto-ereignis',
      methode: 'POST',
      art: 'route',
    });
    return antwort(503, 'temporarily_unavailable');
  }
  protokoll.info('Konto-Ereignis', {
    requestId,
    art: ereignis.art,
    ...ergebnis,
    verzoegerungMs: Math.max(0, Date.now() - ereignis.zeitpunkt.getTime()),
  });
  return antwort(200);
}
