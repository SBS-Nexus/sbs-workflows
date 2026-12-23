import { NextResponse, type NextRequest } from 'next/server';
import { hubLinks } from '@/lib/learning-shell';
import { CSP_HEADER, NONCE_HEADER, erzeugeNonce, inhaltsRichtlinie } from '@/server/security/csp';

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

/**
 * Anfrage-Kennung (E06): Jede Anfrage bekommt eine neue, als `x-request-id`
 * für den Server und als `X-Request-Id` in jeder Antwort, auch bei Umleitung
 * und Abweisung. Die Anmeldung über das gemeinsame Konto schreibt sie in ihre
 * Protokollzeilen (`server/auth/zentral-protokoll.ts`). 16
 * Hexadezimalzeichen aus einer zufälligen UUID; was der Client unter diesem
 * Namen mitschickt, wird überschrieben.
 */
const ANFRAGE_KOPF = 'x-request-id';

function erzeugeAnfrageKennung(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 16);
}

function withSecurityHeaders(
  response: NextResponse,
  richtlinie: string,
  anfrageKennung: string,
): NextResponse {
  response.headers.set(CSP_HEADER, richtlinie);
  response.headers.set(ANFRAGE_KOPF, anfrageKennung);
  if ((process.env.APP_URL ?? '').startsWith('https://')) {
    response.headers.set('Strict-Transport-Security', HSTS_VALUE);
  }
  return response;
}

export default function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const nonce = erzeugeNonce();
  const richtlinie = inhaltsRichtlinie(nonce, {
    entwicklung: process.env.NODE_ENV !== 'production',
  });
  const anfrageKennung = erzeugeAnfrageKennung();
  const sicher = (response: NextResponse): NextResponse =>
    withSecurityHeaders(response, richtlinie, anfrageKennung);

  // --- Herkunftsprüfung für schreibende Anfragen -------------------------
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');

    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return sicher(new NextResponse('Ungültige Herkunft der Anfrage.', { status: 403 }));
        }
      } catch {
        return sicher(new NextResponse('Ungültige Herkunft der Anfrage.', { status: 403 }));
      }
    }
  }

  // --- Umgezogene Bereiche ------------------------------------------------
  const hubZiel = hubOrganisationUrl(pathname);
  if (hubZiel && (request.method === 'GET' || request.method === 'HEAD')) {
    return sicher(NextResponse.redirect(hubZiel, 307));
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
    return sicher(NextResponse.redirect(url));
  }

  // Next.js liest die Richtlinie beim Rendern aus der ANFRAGE und versieht
  // seine Skripte mit dem Nonce; das Themen-Skript im Layout liest `x-nonce`.
  // Diese Werte und die Anfrage-Kennung werden gesetzt, nicht übernommen: Was
  // der Client unter diesen Namen mitschickt, zählt nicht.
  const anfrageKoepfe = new Headers(request.headers);
  anfrageKoepfe.set(NONCE_HEADER, nonce);
  anfrageKoepfe.set(CSP_HEADER, richtlinie);
  anfrageKoepfe.set(ANFRAGE_KOPF, anfrageKennung);
  return sicher(NextResponse.next({ request: { headers: anfrageKoepfe } }));
}

export const config = {
  matcher: [
    // Statische Dateien, die Pyodide-Laufzeit und der Service Worker werden
    // nicht geprüft. Ihre CSP (ohne Nonce) setzt next.config.ts.
    '/((?!_next/static|_next/image|favicon.ico|pyodide/|sw.js).*)',
  ],
};
