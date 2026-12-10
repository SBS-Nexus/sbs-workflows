'use server';

import { redirect } from 'next/navigation';
import { verifyPassword } from '@/server/auth/password';
import { destroyAllSessions, requireUser, zentralFrischBestaetigt } from '@/server/auth/session';
import { zentraleAnmeldungAktiv } from '@/server/auth/zentral';
import { prisma } from '@/server/db/prisma';
import { getEnv } from '@/server/env';
import { erstelleDatenauskunft, type Datenauskunft } from '@/server/konto/datenauskunft';
import { loescheKonto } from '@/server/konto/kontoloeschung';
import { enforceRateLimit, RATE_LIMITS, RateLimitError } from '@/server/security/rate-limit';
import { protokolliereAktion } from '@/server/observability/aktion';

/** Datenauskunft und Kontolöschung. Beide wirken nur auf das angemeldete Konto. */

export type DatenauskunftErgebnis = ({ ok: true } & Datenauskunft) | { ok: false; meldung: string };

export async function datenauskunftAction(): Promise<DatenauskunftErgebnis> {
  return protokolliereAktion('account.export', async () => {
    const user = await requireUser();

    try {
      await enforceRateLimit(`datenauskunft:${user.id}`, RATE_LIMITS.datenauskunft);
    } catch (error) {
      if (error instanceof RateLimitError) return { ok: false, meldung: error.message };
      throw error;
    }

    return { ok: true, ...(await erstelleDatenauskunft(user.id)) };
  });
}

export interface LoeschState {
  meldung?: string;
}

/**
 * Vor dem Löschen steht das getippte Wort und eine erneute Anmeldung: mit dem
 * gemeinsamen Konto eine höchstens zehn Minuten alte, sonst das Passwort.
 */
export async function loescheKontoAction(
  _vorher: LoeschState,
  formData: FormData,
): Promise<LoeschState> {
  return protokolliereAktion('account.delete', async () => {
    const user = await requireUser();

    if (getEnv().FEATURE_KONTO_LOESCHEN !== 'an') {
      return { meldung: 'Das Löschen ist hier gerade nicht möglich. Es wurde nichts gelöscht.' };
    }

    const bestaetigung = formData.get('bestaetigung');
    if (typeof bestaetigung !== 'string' || bestaetigung.trim().toLowerCase() !== 'löschen') {
      return { meldung: 'Tippe zur Bestätigung das Wort „löschen“. Es wurde nichts gelöscht.' };
    }

    try {
      await enforceRateLimit(`konto-loeschen:${user.id}`, RATE_LIMITS.kontoLoeschen);
    } catch (error) {
      if (error instanceof RateLimitError) return { meldung: error.message };
      throw error;
    }

    const { passwordHash } = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true },
    });

    if (passwordHash === null || zentraleAnmeldungAktiv()) {
      if (!(await zentralFrischBestaetigt())) {
        return {
          meldung:
            'Deine Bestätigung ist abgelaufen. Lade die Seite neu und bestätige noch einmal mit deinem Lernpfade-Konto.',
        };
      }
    } else {
      const passwort = formData.get('passwort');
      if (typeof passwort !== 'string' || !(await verifyPassword(passwort, passwordHash))) {
        return { meldung: 'Das Passwort stimmt nicht. Es wurde nichts gelöscht.' };
      }
    }

    await loescheKonto(user.id);
    // Die Sitzungen sind mit dem Konto gelöscht; hier gehen noch die Cookies.
    await destroyAllSessions(user.id);

    redirect('/konto-geloescht');
  });
}
