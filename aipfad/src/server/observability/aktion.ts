import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { anfrageKennung } from './anfrage';
import { fehlerArt, logger } from './logger';

/**
 * E06 — Protokoll jeder Server Action.
 *
 * Jede exportierte Server Action läuft durch diese Hülle
 * (`tests/unit/beobachtbarkeit.test.ts` prüft das). Sie schreibt genau eine
 * Zeile je Aufruf:
 *
 *  - `action_completed` mit `outcome`:
 *    - `ok`: Die Aktion lief durch.
 *    - `rejected`: Sie lehnte ab, etwa wegen ungültiger Eingabe oder
 *      Ratengrenze (Ergebnis mit `ok: false`).
 *    - `redirect`: Sie endete mit einer Weiterleitung von Next.js.
 *  - `action_failed` mit `errorType`, wenn sie mit einem Fehler endete. Der
 *    Fehler geht danach unverändert weiter, an die Fehlerseite und an den
 *    Fehlerbericht.
 *
 * Mehr steht nicht in der Zeile: keine Eingaben, keine Antworten, keine
 * Konto-Kennung. Wer mehr braucht, findet die übrigen Zeilen derselben
 * Anfrage über `requestId`.
 */
export async function protokolliereAktion<T>(
  aktion: string,
  ausfuehren: () => Promise<T>,
): Promise<T> {
  const requestId = await anfrageKennung();
  const begonnen = performance.now();
  const dauer = () => Math.round(performance.now() - begonnen);

  let ergebnis: T;
  try {
    ergebnis = await ausfuehren();
  } catch (fehler) {
    if (istSteuersignal(fehler)) {
      logger.info('action_completed', {
        requestId,
        action: aktion,
        outcome: 'redirect',
        durationMs: dauer(),
      });
    } else {
      logger.error('action_failed', {
        requestId,
        action: aktion,
        errorType: fehlerArt(fehler),
        durationMs: dauer(),
      });
    }
    throw fehler;
  }

  logger.info('action_completed', {
    requestId,
    action: aktion,
    outcome: abgelehnt(ergebnis) ? 'rejected' : 'ok',
    durationMs: dauer(),
  });
  return ergebnis;
}

/** Ein Ergebnis mit `ok: false` ist eine Ablehnung, kein Fehler. */
function abgelehnt(ergebnis: unknown): boolean {
  return (
    typeof ergebnis === 'object' &&
    ergebnis !== null &&
    'ok' in ergebnis &&
    (ergebnis as { ok: unknown }).ok === false
  );
}

/**
 * Weiterleitungen und `notFound()` wirft Next.js als Fehler. `unstable_rethrow`
 * erkennt sie: Es wirft genau diese weiter und lässt alles andere durch.
 */
function istSteuersignal(fehler: unknown): boolean {
  try {
    unstable_rethrow(fehler);
  } catch (weitergereicht) {
    return weitergereicht === fehler;
  }
  return false;
}
