import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/server/auth/session';
import { sucheintraege } from '@/server/services/sucheintraege';

/**
 * Einträge der Schnellsuche (`GET /api/suche`).
 *
 * KANONISCH ist `docs/learning-shell/search-route.ts`; jede App führt eine
 * bytegleiche Kopie (geprüft von `scripts/check-learning-shell.mjs`).
 *
 * Die Schnellsuche lädt sie erst beim Öffnen. So zahlt nicht jeder
 * Seitenaufruf für eine Liste, die nur manche brauchen. Gesucht wird im
 * Browser: Was jemand eintippt, erfährt der Server nie.
 */
export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  const headers = { 'Cache-Control': 'private, no-store' };
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401, headers });
  return NextResponse.json({ entries: await sucheintraege(user.id) }, { headers });
}
