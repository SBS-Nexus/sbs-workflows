'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { prisma } from '@/server/db/prisma';
// Kein `import type`: die Fehlerklasse wird als Wert für `instanceof` gebraucht.
import { Prisma } from '@/generated/prisma/client';
import { checkPasswordStrength, hashPassword, verifyPassword } from '@/server/auth/password';
import {
  createSession,
  destroyAllSessions,
  destroySession,
  pruneExpiredSessions,
  requireUser,
} from '@/server/auth/session';
import { abmeldeAdresse, zentraleAnmeldungAktiv, zentralerZugang } from '@/server/auth/zentral';
import { anfrageKennung } from '@/server/observability/anfrage';
import { fehlerArt, logger } from '@/server/observability/logger';
import { clientIpAus } from '@/server/security/client-ip';
import { enforceRateLimit, RATE_LIMITS, RateLimitError } from '@/server/security/rate-limit';
import { protokolliereAktion } from '@/server/observability/aktion';

/**
 * Server Actions für Registrierung, Anmeldung und Abmeldung. Übernommen aus
 * PythonPfad/SQLPfad. Next.js prüft bei Server Actions bereits den
 * Origin-Header gegen den Host (eingebauter CSRF-Schutz).
 */

export interface FormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Bitte gib einen Namen mit mindestens zwei Zeichen an.').max(80),
  email: z.email('Das sieht nicht wie eine E-Mail-Adresse aus.').max(200),
  password: z.string().min(1, 'Bitte gib ein Passwort ein.').max(200),
});

const loginSchema = z.object({
  email: z.email('Das sieht nicht wie eine E-Mail-Adresse aus.').max(200),
  password: z.string().min(1, 'Bitte gib dein Passwort ein.').max(200),
});

/**
 * Die IP, auf die alle Ratengrenzen dieser Datei aufsetzen. Welche Kopfzeile
 * zählt und warum, steht in `server/security/client-ip.ts`. Anlass für die
 * Regel war die Sicherheitsprüfung zu PR #29: Ein vom Client gesetzter Eintrag
 * in `x-forwarded-for` hebelte sämtliche Anmelde- und Registrierungsgrenzen
 * aus. Seit dem Umzug auf Railway zählt `x-real-ip` statt
 * `x-vercel-forwarded-for`.
 */
async function clientIp(): Promise<string> {
  return clientIpAus(await headers());
}

async function requestKey(prefix: string, identifier: string): Promise<string> {
  return `${prefix}:${await clientIp()}:${identifier.toLowerCase()}`;
}

/**
 * Zusätzlich zur Pro-Konto-Grenze in `requestKey()` wird hier eine reine
 * IP-Grenze durchgesetzt — sonst eröffnet jede neue E-Mail-Adresse einen
 * frischen Zähler, und jemand könnte von derselben IP aus unbegrenzt viele
 * Adressen durchprobieren (Credential Stuffing, Massen-Enumeration
 * registrierter Adressen). Siehe `server/security/rate-limit.ts`.
 */
async function enforcePerIpLimit(
  config: Parameters<typeof enforceRateLimit>[1],
  prefix: string,
): Promise<void> {
  await enforceRateLimit(`${prefix}-ip:${await clientIp()}`, config);
}

/**
 * Grenze allein auf das Konto, ohne IP-Anteil.
 *
 * `requestKey()` kombiniert IP UND E-Mail. Das bremst viele Versuche von
 * EINER Herkunft gegen ein Konto, lässt aber die andere Richtung offen: wer
 * über viele Herkünfte verfügt, bekommt die zehn Versuche je Herkunft erneut
 * und kann ein einzelnes, gezielt ausgewähltes Konto beliebig lange
 * beschießen. Diese kontobezogene Grenze schließt genau diese Richtung
 * (Sicherheitsprüfung zu PR #29).
 */
async function enforcePerAccountLimit(
  config: Parameters<typeof enforceRateLimit>[1],
  prefix: string,
  email: string,
): Promise<void> {
  await enforceRateLimit(`${prefix}-konto:${email.toLowerCase()}`, config);
}

/**
 * Läuft die Anmeldung über das gemeinsame Konto (E4.2), nehmen die eigenen
 * Formulare nichts mehr an. Die Seiten leiten dann ohnehin weiter; diese
 * Prüfung hält auch direkte Aufrufe der Server Actions ab.
 */
const ZENTRAL_HINWEIS: FormState = {
  ok: false,
  error: 'Die Anmeldung läuft jetzt über dein Lernpfade-Konto. Lade die Seite bitte neu.',
};

export async function registerAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return protokolliereAktion('auth.register', async () => {
    if (zentraleAnmeldungAktiv()) return ZENTRAL_HINWEIS;

    const parsed = registerSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
    });

    if (!parsed.success) {
      return {
        ok: false,
        fieldErrors: Object.fromEntries(
          parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      };
    }

    const email = parsed.data.email.toLowerCase();

    try {
      await enforceRateLimit(await requestKey('register', email), RATE_LIMITS.register);
      await enforcePerIpLimit(RATE_LIMITS.registerPerIp, 'register');
    } catch (error) {
      if (error instanceof RateLimitError) return { ok: false, error: error.message };
      throw error;
    }

    const strength = checkPasswordStrength(parsed.data.password, email);
    if (!strength.ok) {
      return { ok: false, fieldErrors: { password: strength.problems.join(' ') } };
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return {
        ok: false,
        fieldErrors: {
          email: 'Für diese Adresse gibt es bereits ein Konto. Melde dich stattdessen an.',
        },
      };
    }

    // Zwischen der Prüfung oben und diesem `create` liegt ein Zeitfenster: Zwei
    // gleichzeitige Registrierungen für dieselbe, bislang unbenutzte Adresse
    // kommen beide an der Prüfung vorbei, und eine scheitert dann am
    // Unique-Index. Ohne diese Behandlung bekäme sie eine Serverfehlerseite
    // statt der normalen Rückmeldung "Adresse ist schon vergeben"
    // (Codex-Review auf PR #29, b41d724).
    let user: { id: string };
    try {
      user = await prisma.user.create({
        data: {
          email,
          name: parsed.data.name,
          passwordHash: await hashPassword(parsed.data.password),
        },
        select: { id: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return {
          ok: false,
          fieldErrors: {
            email: 'Für diese Adresse gibt es bereits ein Konto. Melde dich stattdessen an.',
          },
        };
      }
      throw error;
    }

    await createSession(user.id);
    redirect('/onboarding');
  });
}

export async function loginAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return protokolliereAktion('auth.login', async () => {
    if (zentraleAnmeldungAktiv()) return ZENTRAL_HINWEIS;

    const parsed = loginSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    if (!parsed.success) {
      return {
        ok: false,
        fieldErrors: Object.fromEntries(
          parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      };
    }

    const email = parsed.data.email.toLowerCase();

    try {
      await enforceRateLimit(await requestKey('login', email), RATE_LIMITS.login);
      await enforcePerIpLimit(RATE_LIMITS.loginPerIp, 'login');
      await enforcePerAccountLimit(RATE_LIMITS.loginPerAccount, 'login', email);
    } catch (error) {
      if (error instanceof RateLimitError) return { ok: false, error: error.message };
      throw error;
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Auch bei unbekannter Adresse wird ein Hash geprüft, sonst ließe sich an
    // der Antwortzeit ablesen, welche Adressen registriert sind.
    const passwordHash =
      user?.passwordHash ??
      'scrypt$65536$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
    const valid = await verifyPassword(parsed.data.password, passwordHash);

    if (!user || !valid) {
      return { ok: false, error: 'E-Mail-Adresse oder Passwort stimmen nicht.' };
    }

    await pruneExpiredSessions();
    await createSession(user.id);

    redirect(user.onboardingCompleted ? '/pfad' : '/onboarding');
  });
}

/**
 * Beendet die Sitzung in AIPfad. War sie über das gemeinsame Konto
 * entstanden, geht es dort weiter, damit die Abmeldung auch dort gilt; das
 * Konto leitet danach zur Startseite zurück. Ist es nicht erreichbar, bleibt
 * die Person in AIPfad trotzdem abgemeldet.
 */
export async function logoutAction(): Promise<void> {
  return protokolliereAktion('auth.logout', async () => {
    const beendet = await destroySession();
    redirect(await zielNachAbmeldung(beendet));
  });
}

/**
 * „Überall abmelden“ (E05A): beendet jede Sitzung der Person in AIPfad, auf
 * allen Geräten, auch die aktuelle. Danach geht es wie beim Abmelden über das
 * gemeinsame Konto, damit dieser Browser auch dort abgemeldet ist.
 */
export async function ueberallAbmeldenAction(): Promise<void> {
  return protokolliereAktion('auth.logout_everywhere', async () => {
    const user = await requireUser();
    const beendet = await destroySession();
    await destroyAllSessions(user.id);
    redirect(await zielNachAbmeldung(beendet));
  });
}

/**
 * Wohin nach dem Abmelden: War die Sitzung über das gemeinsame Konto
 * entstanden, zu dessen Abmeldung, sonst zur Startseite. Ist das Konto nicht
 * erreichbar, bleibt die Person in AIPfad trotzdem abgemeldet.
 */
async function zielNachAbmeldung(beendet: {
  zentral: boolean;
  idToken: string | null;
}): Promise<string> {
  const zugang = beendet.zentral ? zentralerZugang() : null;
  if (!zugang) return '/';
  try {
    return (await abmeldeAdresse(zugang, beendet.idToken)).href;
  } catch (fehler) {
    logger.warn('Abmeldung beim gemeinsamen Konto nicht möglich', {
      requestId: await anfrageKennung(),
      errorType: fehlerArt(fehler),
    });
    return '/';
  }
}
