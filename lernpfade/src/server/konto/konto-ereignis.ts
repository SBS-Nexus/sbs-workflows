import 'server-only';
import type { BeendeteMitgliedschaften } from '../organisation/dienst.ts';
import { protokoll } from './protokoll.ts';
import {
  leseKontoEreignis,
  pruefeEreignisSignatur,
  UngueltigesEreignis,
  type KontoEreignisArt,
} from './zentral-ereignis.ts';

/**
 * Konto-Ereignisse im Hub (E05B): was `POST /auth/konto-ereignis` mit einer
 * Zustellung des gemeinsamen Kontos tut. Ohne Next und ohne Datenbank (die
 * Wirkung reicht die Route herein), damit es sich mit `node --test`
 * prüfen lässt. Gleiche Prüfungen und Antworten wie in den Apps
 * (`docs/learning-auth/route-konto-ereignis.ts`); statt Sitzungszeilen zu
 * löschen, trägt der Hub einen Sperrvermerk ein (`sperrliste.ts`). Ist das
 * Konto gelöscht, enden dazu alle Mitgliedschaften der Person
 * (`beendeMitgliedschaften` in `../organisation/dienst.ts`).
 *
 * ZITADEL stellt jedes Ereignis einmal zu und wiederholt nicht. Darum hängt
 * die Antwort nur an der Datenbank, und ein gescheiterter Schritt hält den
 * anderen nicht auf. Dasselbe Ereignis zweimal schadet nicht. Verpasste
 * Löschungen holt der Konto-Abgleich nach (`konto-abgleich.ts`).
 * Das Protokoll nennt nie die Person (`sub`).
 */

export const MAX_INHALT = 32_768;

export interface Zustellung {
  contentType: string | null;
  /** Kopf `ZITADEL-Signature`. */
  signatur: string | null;
  inhalt: string;
}

/** Das Ereignis, nach dem es die Person beim gemeinsamen Konto nicht mehr gibt. */
const KONTO_GELOESCHT: KontoEreignisArt = 'user.removed';

/** Was ein Ereignis in der Datenbank des Hubs bewirkt. */
export interface EreignisWirkung {
  /** Sitzungen der Person, die vor `vor` begannen, gelten nicht mehr. */
  sperren: (sub: string, vor: Date) => Promise<void>;
  /** Alle Mitgliedschaften der Person enden. */
  mitgliedschaftenBeenden: (sub: string) => Promise<BeendeteMitgliedschaften>;
}

export type EreignisAntwort = { status: 200 } | { status: 400 | 401 | 503; error: string };

const log = (stufe: 'info' | 'warn' | 'error', meldung: string, felder?: Record<string, unknown>) =>
  protokoll('hub-konto-ereignis', stufe, meldung, felder);

export async function verarbeiteKontoEreignis(
  zustellung: Zustellung,
  schluessel: string,
  wirkung: EreignisWirkung,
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

  let gescheitert = false;
  const melde = (schritt: 'Sperrvermerk' | 'Mitgliedschaften', fehler: unknown) => {
    gescheitert = true;
    log('error', 'Konto-Ereignis nicht verarbeitet', {
      art: ereignis.art,
      schritt,
      errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
    });
  };

  try {
    await wirkung.sperren(ereignis.sub, ereignis.zeitpunkt);
  } catch (fehler) {
    melde('Sperrvermerk', fehler);
  }

  let beendet: number | undefined;
  if (ereignis.art === KONTO_GELOESCHT) {
    try {
      const ende = await wirkung.mitgliedschaftenBeenden(ereignis.sub);
      beendet = ende.beendet;
      for (const organisationId of ende.ohneAdmin) {
        log('warn', 'Organisation ohne Admin', { grund: 'Konto gelöscht', organisationId });
      }
      for (const fehler of ende.fehler) melde('Mitgliedschaften', fehler);
    } catch (fehler) {
      melde('Mitgliedschaften', fehler);
    }
  }

  if (gescheitert) return { status: 503, error: 'temporarily_unavailable' };
  log('info', 'Konto-Ereignis', {
    art: ereignis.art,
    ...(beendet === undefined ? {} : { mitgliedschaften: beendet }),
    verzoegerungMs: Math.max(0, jetzt - ereignis.zeitpunkt.getTime()),
  });
  return { status: 200 };
}
