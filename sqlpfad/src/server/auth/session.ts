import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { prisma } from '@/server/db/prisma';
import { getEnv } from '@/server/env';
import { anmeldezeitAus } from '@/server/auth/zentral-identitaet';
import { isSecureDeployment } from '@/server/site';
import type { UserModel } from '@/generated/prisma/models';

/**
 * Sitzungsverwaltung.
 *
 * Warum eine eigene Implementierung und keine fertige Bibliothek?
 * Auth.js liegt für den App Router derzeit als Vorabversion vor. Das Lernmodell
 * dieser Anwendung braucht nur E-Mail und Passwort ohne Fremdanbieter. Eine
 * überschaubare, vollständig geprüfte Eigenimplementierung nach bekanntem Muster
 * ist hier tragfähiger als eine Vorabversion – siehe docs/ARCHITEKTUR.md.
 *
 * Verfahren:
 *  - Das Sitzungstoken ist ein zufälliger 32-Byte-Wert (opak, ohne Inhalt).
 *  - In der Datenbank liegt nur dessen SHA-256-Hash. Ein Datenbankleck gibt
 *    damit keine übernehmbaren Sitzungen preis.
 *  - Das Cookie ist httpOnly, SameSite=Lax und secure, sobald APP_URL auf
 *    https zeigt.
 *  - Zusätzlich zum SameSite-Schutz wird für Formulare ein
 *    Double-Submit-CSRF-Token verwendet.
 */

const SESSION_COOKIE = 'sqlpfad_session';
const CSRF_COOKIE = 'sqlpfad_csrf';
const SESSION_TTL_DAYS = 30;
/**
 * Leerlauf-Ablauf: Eine Sitzung, die sieben Tage nicht benutzt wurde, gilt als
 * beendet, auch wenn ihre feste Laufzeit von 30 Tagen noch nicht um ist.
 * Gemessen an `lastSeenAt`, das höchstens alle 15 Minuten fortgeschrieben
 * wird; die Grenze ist damit auf 15 Minuten genau.
 */
const SESSION_IDLE_DAYS = 7;
const SESSION_IDLE_MS = SESSION_IDLE_DAYS * 24 * 60 * 60 * 1000;
/** Nach dieser Zeit wird `lastSeenAt` erneut geschrieben (spart Schreiblast). */
const TOUCH_INTERVAL_MS = 15 * 60 * 1000;

/** Abgelaufen nach der festen Laufzeit oder nach sieben Tagen ohne Nutzung. */
export function sitzungAbgelaufen(
  sitzung: { expiresAt: Date; lastSeenAt: Date },
  jetzt: number = Date.now(),
): boolean {
  return (
    sitzung.expiresAt.getTime() < jetzt || jetzt - sitzung.lastSeenAt.getTime() > SESSION_IDLE_MS
  );
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'LEARNER' | 'ADMIN';
  onboardingCompleted: boolean;
  placementCompleted: boolean;
  reduceMotion: boolean;
  theme: string;
  locale: string;
  timezone: string;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Darf das `Secure`-Merkmal auf die Cookies?
 *
 * Es hängt an der konfigurierten Adresse und nicht mehr an `NODE_ENV`. Der
 * Unterschied ist keine Feinheit, sondern schlägt in beide Richtungen zu:
 *
 * Wer die Anwendung mit `NODE_ENV=production` hinter einfachem HTTP betreibt –
 * etwa zum Ausprobieren im Heimnetz – bekam bisher `Secure`-Cookies, die der
 * Browser über HTTP nie zurückschickt. Die Anmeldung meldet dann Erfolg und
 * wirft einen sofort wieder hinaus, ohne Fehlermeldung. Umgekehrt lief eine
 * Vorschauumgebung unter HTTPS ohne `Secure` und gab ihre Sitzungscookies
 * damit auch über eine unverschlüsselte Verbindung preis.
 *
 * `APP_URL` beschreibt, wie die Anwendung tatsächlich erreichbar ist. Genau
 * das ist die Frage, um die es hier geht.
 */
function cookiesNeedSecureFlag(): boolean {
  return isSecureDeployment();
}

/** Legt eine neue Sitzung an und setzt die Cookies. */
/** Bei einer Anmeldung über das gemeinsame Konto (E4.4). */
export interface ZentraleSitzung {
  sid: string | null;
  idToken: string;
}

export async function createSession(userId: string, zentral?: ZentraleSitzung): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const csrfSecret = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const headerList = await headers();
  const userAgent = headerList.get('user-agent')?.slice(0, 255) ?? null;

  await prisma.authSession.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      csrfSecret,
      expiresAt,
      userAgent,
      oidcSid: zentral?.sid ?? null,
      oidcIdToken: zentral?.idToken ?? null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookiesNeedSecureFlag(),
    path: '/',
    expires: expiresAt,
  });
  // Das CSRF-Cookie muss für JavaScript lesbar sein (Double Submit).
  // Es ist kein Geheimnis im engeren Sinn: Es beweist nur, dass die Anfrage aus
  // dem eigenen Ursprung stammt.
  cookieStore.set(CSRF_COOKIE, csrfSecret, {
    httpOnly: false,
    sameSite: 'lax',
    secure: cookiesNeedSecureFlag(),
    path: '/',
    expires: expiresAt,
  });
}

/**
 * Beendet die Sitzung dieses Browsers. Gibt zurück, ob sie über das
 * gemeinsame Konto entstanden war; dann muss die Abmeldung dort weitergehen.
 */
export async function destroySession(): Promise<{ zentral: boolean; idToken: string | null }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  let ergebnis = { zentral: false, idToken: null as string | null };

  if (token) {
    const sitzung = await prisma.authSession.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { oidcIdToken: true },
    });
    if (sitzung?.oidcIdToken) ergebnis = { zentral: true, idToken: sitzung.oidcIdToken };
    await prisma.authSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(CSRF_COOKIE);
  return ergebnis;
}

/**
 * Rückkanal-Abmeldung (E4.2): Beendet die Sitzungen, die zu einer Sitzung
 * beim gemeinsamen Konto gehören. Mit `sid` genau diese, sonst alle über das
 * gemeinsame Konto entstandenen Sitzungen der Person. Gibt die Anzahl zurück.
 */
export async function destroyZentraleSitzungen(auftrag: {
  sid: string | null;
  sub: string | null;
}): Promise<number> {
  if (auftrag.sid) {
    const result = await prisma.authSession.deleteMany({
      where: {
        oidcSid: auftrag.sid,
        ...(auftrag.sub ? { user: { authSubject: auftrag.sub } } : {}),
      },
    });
    return result.count;
  }
  if (auftrag.sub) {
    const result = await prisma.authSession.deleteMany({
      where: { user: { authSubject: auftrag.sub }, oidcIdToken: { not: null } },
    });
    return result.count;
  }
  return 0;
}

/**
 * Wann sich die Person für diese Sitzung zuletzt beim gemeinsamen Konto
 * angemeldet hat (`auth_time`), oder `null` bei einer Sitzung ohne das
 * gemeinsame Konto. Grundlage der Bestätigung vor dem Löschen (E4.4).
 */
/** So lange nach einer frischen Anmeldung beim Konto darf gelöscht werden. */
export const BESTAETIGUNG_GILT_MS = 10 * 60 * 1000;

export async function zentraleAnmeldezeit(): Promise<Date | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sitzung = await prisma.authSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { oidcIdToken: true },
  });
  return anmeldezeitAus(sitzung?.oidcIdToken);
}

/** Liegt die letzte Anmeldung beim gemeinsamen Konto höchstens zehn Minuten zurück? */
export async function zentralFrischBestaetigt(jetzt: number = Date.now()): Promise<boolean> {
  const anmeldezeit = await zentraleAnmeldezeit();
  return anmeldezeit !== null && jetzt - anmeldezeit.getTime() <= BESTAETIGUNG_GILT_MS;
}

export async function destroyAllSessions(userId: string): Promise<void> {
  await prisma.authSession.deleteMany({ where: { userId } });
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(CSRF_COOKIE);
}

/**
 * Liest die aktuelle Sitzung.
 *
 * `cache()` sorgt dafür, dass pro Anfrage höchstens eine Datenbankabfrage
 * entsteht, auch wenn mehrere Server Components die Nutzerin bzw. den Nutzer
 * benötigen.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;

  if (sitzungAbgelaufen(session)) {
    await prisma.authSession.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }

  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    await prisma.authSession
      .update({ where: { id: session.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }

  return toSessionUser(session.user);
});

function toSessionUser(user: UserModel): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    placementCompleted: user.placementCompleted,
    reduceMotion: user.reduceMotion,
    theme: user.theme,
    locale: user.locale,
    timezone: user.timezone,
  };
}

/** Erzwingt eine angemeldete Sitzung. Wirft, wenn keine vorhanden ist. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

/**
 * Für Seiten: ohne gültige Sitzung zur Anmeldung, statt zu werfen.
 *
 * Das Cookie kann eine Sitzung überleben, die es nicht mehr gibt: nach sieben
 * Tagen Leerlauf, nach „Überall abmelden“ auf einem anderen Gerät oder nach
 * der Abmeldung beim gemeinsamen Konto. Der Proxy sieht nur das Cookie und
 * lässt durch. Der Rahmen leitet dann zur Anmeldung, aber die Seite rendert
 * parallel dazu. Würfe sie, ginge jede solche Rückkehr als Serverfehler in
 * den Fehlerbericht. Server Actions nehmen weiter `requireUser()`: Dort ist
 * der Fehler die richtige Antwort.
 */
export async function requirePageUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  return user;
}

/**
 * Erzwingt eine Sitzung mit Adminrolle.
 *
 * Leitet um, statt zu werfen. Wer angemeldet ist und `/admin` aufruft, hat sich
 * verlaufen oder war neugierig – beides verdient keine Fehlerseite, sondern den
 * Weg zurück. Ein Fehlerbild bekäme man ohnehin nur roh zu sehen: Es gibt in
 * dieser Anwendung keine `error.tsx`, und eine dafür einzuführen hieße, für
 * einen Fall zu bauen, der kein Fehler ist.
 *
 * `redirect()` wirft intern und beendet das Rendern. Der Rückgabewert gilt
 * deshalb nur für den Fall, dass die Rolle stimmt.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') redirect('/fortschritt');
  return user;
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Nicht angemeldet.');
    this.name = 'UnauthorizedError';
  }
}

/*
 * Ein `ForbiddenError` stand hier einmal. Er ist entfernt, seit `requireAdmin`
 * umleitet statt zu werfen: Eine Fehlerklasse, die niemand wirft und niemand
 * fängt, sieht wie eine Absicherung aus und ist keine.
 */

// ---------------------------------------------------------------------------
// CSRF
// ---------------------------------------------------------------------------

/**
 * Prüft das Double-Submit-Token.
 *
 * Next.js prüft bei Server Actions bereits Origin gegen Host. Diese zusätzliche
 * Prüfung deckt die Route Handler ab und bleibt auch dann wirksam, wenn ein
 * Reverse Proxy die Header umschreibt.
 */
export async function assertCsrf(providedToken: string | null | undefined): Promise<void> {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE)?.value;

  if (!cookieToken || !providedToken) {
    throw new CsrfError();
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(providedToken);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new CsrfError();
  }
}

export async function getCsrfToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CSRF_COOKIE)?.value ?? null;
}

export class CsrfError extends Error {
  constructor() {
    super('Die Anfrage konnte nicht bestätigt werden. Bitte lade die Seite neu.');
    this.name = 'CsrfError';
  }
}

/**
 * Entfernt Sitzungen, deren Laufzeit um ist oder die sieben Tage ruhten. Wird
 * beim Anmelden nebenbei ausgeführt.
 */
export async function pruneExpiredSessions(jetzt: number = Date.now()): Promise<number> {
  const result = await prisma.authSession.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: new Date(jetzt) } },
        { lastSeenAt: { lt: new Date(jetzt - SESSION_IDLE_MS) } },
      ],
    },
  });
  return result.count;
}

export interface AktiveSitzung {
  id: string;
  erstelltAm: Date;
  zuletztAktiv: Date;
  /** Kennung des Browsers, so wie er sie bei der Anmeldung schickte. */
  userAgent: string | null;
  /** Die Sitzung, mit der diese Anfrage kommt. */
  aktuell: boolean;
}

/**
 * Die gültigen Sitzungen einer Person, die zuletzt benutzte zuerst. Für die
 * Übersicht im Profil: Wer ein fremdes Gerät darin sieht, kann überall
 * abmelden. Der Token-Hash verlässt diese Funktion nicht.
 */
export async function aktiveSitzungen(
  userId: string,
  jetzt: number = Date.now(),
): Promise<AktiveSitzung[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const aktuellerHash = token ? hashToken(token) : null;
  const zeilen = await prisma.authSession.findMany({
    where: {
      userId,
      expiresAt: { gte: new Date(jetzt) },
      lastSeenAt: { gte: new Date(jetzt - SESSION_IDLE_MS) },
    },
    select: { id: true, tokenHash: true, userAgent: true, createdAt: true, lastSeenAt: true },
    orderBy: { lastSeenAt: 'desc' },
  });
  return zeilen.map((zeile) => ({
    id: zeile.id,
    erstelltAm: zeile.createdAt,
    zuletztAktiv: zeile.lastSeenAt,
    userAgent: zeile.userAgent,
    aktuell: zeile.tokenHash === aktuellerHash,
  }));
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const CSRF_COOKIE_NAME = CSRF_COOKIE;
export const SESSION_TTL_IN_DAYS = SESSION_TTL_DAYS;
export const SESSION_IDLE_IN_DAYS = SESSION_IDLE_DAYS;

/** Nur für Tests und Wartungsskripte. */
export function __hashTokenForTests(token: string): string {
  return hashToken(token);
}

/** Aufbewahrungsfrist für Versuchsdaten anwenden (Datenschutz). */
export async function applyRetentionPolicy(now: Date = new Date()): Promise<number> {
  const days = getEnv().ATTEMPT_RETENTION_DAYS;
  if (days === 0) return 0;

  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const result = await prisma.attempt.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return result.count;
}
