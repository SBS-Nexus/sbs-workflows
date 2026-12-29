import { NextResponse, type NextRequest } from 'next/server';
import {
  HOECHSTENS_JE_ABGLEICH,
  kontoVormerken,
  verbundeneKennungen,
} from '@/server/auth/zentral-loeschung';
import { neueAnfrageId, protokoll } from '@/server/auth/zentral-protokoll';
import { istPlattformDienst } from '@/server/auth/zentral-zugriff';

/**
 * Abgleich mit dem gemeinsamen Konto (E05B). ZITADEL meldet eine Löschung
 * genau einmal (`/auth/konto-ereignis`). War die App gerade gestört, blieben
 * Name, Adresse und Lernstand stehen. Darum fragt der Hub mehrmals am Tag:
 *
 *  - `GET` nennt ihm die Kennungen (`sub`) der verbundenen Personen, sonst
 *    nichts über sie.
 *  - Er schlägt sie beim Konto nach. Nur er hat dort das Leserecht auf alle
 *    Konten; die App bekommt es nicht.
 *  - `POST` nennt der App die Kennungen, deren Löschung das Konto belegt. Sie
 *    merkt diese Personen vor wie nach dem Ereignis. Die 14 Tage beginnen dann,
 *    nicht mit der Löschung: So bleibt auch hier Zeit, einen Irrtum zu bemerken.
 *
 * Beides nur mit dem Diensttoken der Plattform, ein Personentoken oder eine
 * Sitzung öffnet nichts. Gelöscht wird hier nichts. Was scheitert, meldet der
 * Hub; sein nächster Lauf versucht es neu. Beide Male dasselbe schadet nicht.
 */
export const dynamic = 'force-dynamic';

const KOPF = { 'Cache-Control': 'no-store' };
const VERSION = 1;
const MAX_INHALT = 4096;
const KENNUNG = /^[A-Za-z0-9_-]{1,200}$/;

const antwort = (status: number, inhalt: Record<string, unknown>) =>
  NextResponse.json(inhalt, { status, headers: KOPF });

const fehlerart = (fehler: unknown) => (fehler instanceof Error ? fehler.name : 'unbekannt');

/** Streng: genau diese Felder, ein bis fünf verschiedene Kennungen. */
function leseGeloeschte(inhalt: string): string[] | null {
  if (inhalt.length > MAX_INHALT) return null;
  let koerper: unknown;
  try {
    koerper = JSON.parse(inhalt);
  } catch {
    return null;
  }
  if (typeof koerper !== 'object' || koerper === null || Array.isArray(koerper)) return null;
  const { schemaVersion, geloescht, ...rest } = koerper as Record<string, unknown>;
  if (schemaVersion !== VERSION || Object.keys(rest).length > 0) return null;
  if (!Array.isArray(geloescht)) return null;
  if (geloescht.length === 0 || geloescht.length > HOECHSTENS_JE_ABGLEICH) return null;
  if (!geloescht.every((k): k is string => typeof k === 'string' && KENNUNG.test(k))) return null;
  return new Set(geloescht).size === geloescht.length ? geloescht : null;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!(await istPlattformDienst(request))) return antwort(401, { error: 'unauthorized' });
  const requestId = neueAnfrageId(request.headers);
  try {
    const kennungen = await verbundeneKennungen();
    protokoll.info('Konto-Abgleich, Kennungen genannt', { requestId, anzahl: kennungen.length });
    return antwort(200, { schemaVersion: VERSION, kennungen });
  } catch (fehler) {
    protokoll.error('Konto-Abgleich, Kennungen nicht gelesen', {
      requestId,
      errorType: fehlerart(fehler),
    });
    return antwort(503, { error: 'temporarily_unavailable' });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!(await istPlattformDienst(request))) return antwort(401, { error: 'unauthorized' });
  const requestId = neueAnfrageId(request.headers);
  const geloescht = leseGeloeschte(await request.text());
  if (!geloescht) {
    protokoll.warn('Konto-Abgleich abgelehnt', { requestId, grund: 'Form' });
    return antwort(400, { error: 'invalid_request' });
  }

  let vorgemerkt = 0;
  let sitzungen = 0;
  try {
    for (const sub of geloescht) {
      const ergebnis = await kontoVormerken(sub);
      if (ergebnis.vorgemerkt) vorgemerkt += 1;
      sitzungen += ergebnis.sitzungen;
    }
  } catch (fehler) {
    protokoll.error('Konto-Abgleich, nicht alle vorgemerkt', {
      requestId,
      gemeldet: geloescht.length,
      vorgemerkt,
      errorType: fehlerart(fehler),
    });
    return antwort(503, { error: 'temporarily_unavailable' });
  }
  protokoll.info('Konto-Abgleich, vorgemerkt', {
    requestId,
    gemeldet: geloescht.length,
    vorgemerkt,
    sitzungen,
  });
  return antwort(200, { schemaVersion: VERSION, vorgemerkt });
}
