import { NextResponse, type NextRequest } from 'next/server';
import { kanonischesZiel } from '@/lib/kanonische-adresse';

/**
 * Vorgelagerter Schritt jeder Anfrage (in Next.js 16 heißt die Datei
 * `proxy.ts`). Er hat nur eine Aufgabe: Anfragen an alte Adressen des Hubs
 * zur Adresse aus `HUB_URL` weiterleiten (`src/lib/kanonische-adresse.ts`).
 *
 * Gelesen wird bei jeder Anfrage, nicht beim Bauen: `HUB_ALTE_HOSTS` und
 * `HUB_URL` lassen sich bei Railway ändern, ohne neu zu bauen. Ohne
 * `HUB_ALTE_HOSTS` reicht der Schritt jede Anfrage unverändert durch.
 */
export default function proxy(request: NextRequest): NextResponse {
  const ziel = kanonischesZiel(
    {
      methode: request.method,
      hosts: [request.headers.get('x-forwarded-host'), request.headers.get('host')],
      pfad: request.nextUrl.pathname,
      abfrage: request.nextUrl.search,
    },
    { alteHosts: process.env.HUB_ALTE_HOSTS, basis: process.env.HUB_URL },
  );
  return ziel ? NextResponse.redirect(ziel, 307) : NextResponse.next();
}

export const config = {
  // Statische Dateien laden nur Seiten, die schon auf der richtigen Adresse liegen.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
