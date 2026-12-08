import 'server-only';
import { protokoll } from './protokoll.ts';
import {
  leseKontoEreignis,
  pruefeEreignisSignatur,
  UngueltigesEreignis,
} from './zentral-ereignis.ts';

/**
 * Konto-Ereignisse im Hub (E05B): was `POST /auth/konto-ereignis` mit einer
 * Zustellung des gemeinsamen Kontos tut. Ohne Next und ohne Datenbank (den
 * Sperrvermerk reicht die Route herein), damit es sich mit `node --test`
 * prüfen lässt. Gleiche Prüfungen und Antworten wie in den Apps
 * (`docs/learning-auth/route-konto-ereignis.ts`); statt Sitzungszeilen zu
 * löschen, trägt der Hub einen Sperrvermerk ein (`sperrliste.ts`).
 *
 * ZITADEL stellt jedes Ereignis einmal zu und wiederholt nicht. Darum hängt
 * die Antwort nur an der Datenbank. Dasselbe Ereignis zweimal schadet nicht.
 * Das Protokoll nennt nie die Person (`sub`).
 */

export const MAX_INHALT = 32_768;

export interface Zustellung {
  contentType: string | null;
  /** Kopf `ZITADEL-Signature`. */
  signatur: string | null;
  inhalt: string;
}

export type EreignisAntwort = { status: 200 } | { status: 400 | 401 | 503; error: string };

const log = (stufe: 'info' | 'warn' | 'error', meldung: string, felder?: Record<string, unknown>) =>
  protokoll('hub-konto-ereignis', stufe, meldung, felder);

export async function verarbeiteKontoEreignis(
  zustellung: Zustellung,
  schluessel: string,
  sperren: (sub: string, vor: Date) => Promise<void>,
  jetzt: number = Date.now(),
): Promise<EreignisAntwort> {
  if (!(zustellung.contentType ?? '').startsWith('application/json')) {
    return { status: 400, error: 'invalid_request' };
  }
  if (zustellung.inhalt.length > MAX_INHALT) return { status: 400, error: 'invalid_request' };

  if (!pruefeEreignisSignatur(zustellung.inhalt, zustellung.signatur, schluessel, jetzt)) {
    log('warn', 'Konto-Ereignis abgelehnt', { grund: 'Signatur' });
    return { status: 401, error: 'invalid_signature' };
  }

  let ereignis: ReturnType<typeof leseKontoEreignis>;
  try {
    ereignis = leseKontoEreignis(zustellung.inhalt, jetzt);
  } catch (fehler) {
    if (!(fehler instanceof UngueltigesEreignis)) throw fehler;
    log('warn', 'Konto-Ereignis abgelehnt', { grund: fehler.message });
    return { status: 400, error: 'invalid_request' };
  }

  if (!ereignis.beendetSitzungen) {
    log('info', 'Konto-Ereignis ohne Wirkung', { art: ereignis.art });
    return { status: 200 };
  }

  try {
    await sperren(ereignis.sub, ereignis.zeitpunkt);
  } catch (fehler) {
    log('error', 'Konto-Ereignis nicht verarbeitet', {
      art: ereignis.art,
      errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
    });
    return { status: 503, error: 'temporarily_unavailable' };
  }
  log('info', 'Konto-Ereignis', {
    art: ereignis.art,
    verzoegerungMs: Math.max(0, jetzt - ereignis.zeitpunkt.getTime()),
  });
  return { status: 200 };
}
