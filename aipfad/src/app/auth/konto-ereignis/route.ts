import { NextResponse, type NextRequest } from 'next/server';
import { destroyKontoSitzungen } from '@/server/auth/session';
import { zentralerZugang } from '@/server/auth/zentral';
import {
  leseKontoEreignis,
  pruefeEreignisSignatur,
  SIGNATUR_KOPF,
  UngueltigesEreignis,
} from '@/server/auth/zentral-ereignis';
import { neueAnfrageId, protokoll } from '@/server/auth/zentral-protokoll';

/**
 * Ereignisse des gemeinsamen Kontos (E05B): Ändert jemand das Passwort, wird
 * jemand gesperrt, deaktiviert oder gelöscht, schickt ZITADEL das Ereignis
 * signiert hierher, und die App beendet alle Sitzungen der Person, die vor
 * dem Ereignis entstanden sind. Wer sich danach neu anmeldet, behält die
 * neue Sitzung, auch wenn das Ereignis erst später ankommt.
 *
 * ZITADEL stellt jedes Ereignis genau einmal zu und wiederholt nicht. Darum
 * bleibt die Antwort schnell und hängt nur an der Datenbank. Dasselbe
 * Ereignis zweimal schadet nicht: Es löscht nur, was ohnehin weg sein soll.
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

  let sitzungen: number;
  try {
    sitzungen = await destroyKontoSitzungen(ereignis.sub, ereignis.zeitpunkt);
  } catch (fehler) {
    protokoll.error('Konto-Ereignis nicht verarbeitet', {
      requestId,
      art: ereignis.art,
      errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
    });
    return antwort(503, 'temporarily_unavailable');
  }
  protokoll.info('Konto-Ereignis', {
    requestId,
    art: ereignis.art,
    sitzungen,
    verzoegerungMs: Math.max(0, Date.now() - ereignis.zeitpunkt.getTime()),
  });
  return antwort(200);
}
