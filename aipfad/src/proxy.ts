import { NextResponse, type NextRequest } from 'next/server';
import { ANFRAGE_KOPF, erzeugeAnfrageKennung } from '@/server/observability/anfrage-kennung';
import { CSP_HEADER, NONCE_HEADER, erzeugeNonce, inhaltsRichtlinie } from '@/server/security/csp';

/**
 * Vorgelagerte Zugriffsprüfung (Next.js 16: `proxy.ts` statt `middleware.ts`).
 * Übernommen aus PythonPfad/SQLPfad. Prüft nur, ob überhaupt ein
 * Sitzungscookie vorhanden ist – die eigentliche Berechtigungsprüfung für
 * geschützte Fachaktionen erfolgt am Server, derzeit über `requireUser()`.
 * `requireAdmin()` existiert, hat derzeit aber keinen Aufrufer: Es gibt in
 * dieser Ausbaustufe keinen Adminbereich.
 *
 * Zusätzlich wird der Origin bei zustandsverändernden Anfragen gegen den
 * Host geprüft, sofern die Anfrage überhaupt einen Origin mitschickt –
 * fehlt die Kopfzeile, entfällt der Vergleich. Das ergänzt `SameSite=Lax`
 * und die eingebaute Herkunftsprüfung von Next.js für Server Actions; ein
 * Double-Submit-Token gibt es bewusst nicht (E05C, siehe
 * `server/auth/session.ts`).
 *
 * Außerdem setzt der Proxy die Content Security Policy mit einem Nonce, der
 * für jede Anfrage neu erzeugt wird (E05D, siehe `server/security/csp.ts`).
 * Jede Antwort des Proxys trägt sie, auch Umleitung und Abweisung. Was der
 * Matcher auslässt (`_next/static`, `_next/image`, `favicon.ico`), sind
 * fertige Dateien ohne eigenes Dokument; für sie gilt keine CSP.
 *
 * Schließlich vergibt der Proxy jeder Anfrage eine Anfrage-Kennung (E06, siehe
 * `server/observability/anfrage-kennung.ts`): als `x-request-id` an den
 * Server und als `X-Request-Id` in jeder Antwort, auch bei Umleitung und
 * Abweisung.
 */

const PROTECTED_PREFIXES = [
  '/pfad',
  '/lektion',
  '/ueben',
  '/wiederholen',
  '/labs',
  '/auftraege',
  '/fortschritt',
  '/profil',
  '/onboarding',
  '/admin',
];

const SESSION_COOKIE = 'aipfad_session';

const HSTS_VALUE = 'max-age=63072000; includeSubDomains';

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
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
