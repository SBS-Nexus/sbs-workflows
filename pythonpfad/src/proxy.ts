import { NextResponse, type NextRequest } from 'next/server';
import { hubLinks } from '@/lib/learning-shell';

/**
 * Vorgelagerte Zugriffsprüfung (in Next.js 16 heißt diese Datei `proxy.ts`;
 * sie ersetzt die frühere `middleware.ts`).
 *
 * Die Middleware prüft nur, ob überhaupt ein Sitzungscookie vorhanden ist. Sie
 * spart damit unnötige Seitenaufrufe für nicht angemeldete Besuchende. Die
 * eigentliche Berechtigungsprüfung erfolgt bewusst NICHT hier, sondern in jedem
 * Server-Aufruf über `requirePageUser()`, `requireUser()` bzw.
 * `requireAdmin()`: Ein gefälschtes Cookie kommt hier zwar vorbei, scheitert
 * aber sofort an der Datenbankprüfung.
 *
 * Zusätzlich wird der Origin bei zustandsverändernden Anfragen gegen den Host
 * geprüft, sofern die Anfrage einen Origin mitschickt. Das ergänzt
 * `SameSite=Lax` und die eingebaute Herkunftsprüfung von Next.js für Server
 * Actions; ein Double-Submit-Token gibt es bewusst nicht (siehe
 * `server/auth/session.ts`).
 */

const PROTECTED_PREFIXES = [
  '/lernen',
  '/ueben',
  '/projekte',
  '/wiederholen',
  '/fortschritt',
  '/profil',
  '/labor',
  '/onboarding',
  '/einstufung',
  '/admin',
];

/**
 * Seit E5.6 (02.12.2026) liegen Organisationen auf der Plattform, nicht mehr
 * in PythonPfad. Alte Lesezeichen und Einladungslinks führen zum
 * Organisationsbereich im Hub. Ohne konfigurierten Hub gibt es kein Ziel, und
 * die Adressen enden wie jede unbekannte Seite.
 *
 * Bewusst 307 statt 308: Eine dauerhafte Weiterleitung merkt sich der Browser,
 * und eine falsch gesetzte Hub-Adresse ließe sich dann nicht mehr korrigieren.
 */
const MOVED_TO_HUB = ['/organisation', '/einladung'];

function hubOrganisationUrl(pathname: string): string | null {
  const moved = MOVED_TO_HUB.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (!moved) return null;
  const hub = hubLinks(process.env.NEXT_PUBLIC_LEARNING_HUB_URL);
  return hub ? `${hub.home}/organisation` : null;
}

const SESSION_COOKIE = 'pythonpfad_session';

/**
 * HSTS – nur, wenn die Anwendung wirklich unter HTTPS erreichbar ist.
 *
 * `Strict-Transport-Security` weist den Browser an, diese Domain für die
 * genannte Dauer ausschließlich verschlüsselt anzusprechen. Richtig, wenn es
 * HTTPS gibt – eine Falle, wenn nicht: Einmal für `localhost` gesetzt, sperrt
 * der Browser die unverschlüsselte Entwicklung für zwei Jahre, und zwar für
 * *alle* Projekte unter derselben Adresse. Zurücknehmen lässt sich das nur von
 * Hand in den Browsereinstellungen.
 *
 * Die Entscheidung fällt hier und nicht in `next.config.ts`, weil Next die
 * dortigen Kopfzeilen beim Übersetzen einfriert. Hier wird `APP_URL` bei jeder
 * Anfrage gelesen – Übersetzen und Betreiben bleiben getrennt.
 *
 * `includeSubDomains` ist bewusst dabei, `preload` bewusst nicht: Die Aufnahme
 * in die Vorladeliste der Browser ist praktisch unumkehrbar und gehört zu einer
 * ausdrücklichen Entscheidung, nicht in eine Voreinstellung.
 */
const HSTS_VALUE = 'max-age=63072000; includeSubDomains';

function withStrictTransport(response: NextResponse): NextResponse {
  if ((process.env.APP_URL ?? '').startsWith('https://')) {
    response.headers.set('Strict-Transport-Security', HSTS_VALUE);
  }
  return response;
}

export default function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // --- Herkunftsprüfung für schreibende Anfragen -------------------------
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');

    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return withStrictTransport(
            new NextResponse('Ungültige Herkunft der Anfrage.', { status: 403 }),
          );
        }
      } catch {
        return withStrictTransport(
          new NextResponse('Ungültige Herkunft der Anfrage.', { status: 403 }),
        );
      }
    }
  }

  // --- Umgezogene Bereiche ------------------------------------------------
  const hubZiel = hubOrganisationUrl(pathname);
  if (hubZiel && (request.method === 'GET' || request.method === 'HEAD')) {
    return withStrictTransport(NextResponse.redirect(hubZiel, 307));
  }

  // --- Zugriffsschutz ------------------------------------------------------
  const needsSession = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (needsSession && !request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = '/anmelden';
    url.search = '';
    // Nach der Anmeldung geht es dorthin zurück; geprüft wird das Ziel erst
    // beim Verwenden (`sicheresZiel()` in server/auth/zentral-zustand.ts).
    url.searchParams.set('ziel', `${pathname}${request.nextUrl.search}`);
    return withStrictTransport(NextResponse.redirect(url));
  }

  return withStrictTransport(NextResponse.next());
}

export const config = {
  matcher: [
    // Statische Dateien und die Pyodide-Laufzeit werden nicht geprüft.
    '/((?!_next/static|_next/image|favicon.ico|pyodide/).*)',
  ],
};
