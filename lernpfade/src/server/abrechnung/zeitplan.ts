/**
 * E7.3b — Zeitgeber für den Testphasen-Lauf im laufenden Server.
 *
 * Ein Zeitplan bei GitHub liefe nur auf dem Hauptzweig, ein eigener
 * Railway-Dienst kostete extra. Der Hub läuft ohnehin durchgehend; er prüft
 * deshalb stündlich selbst. Doppelte Mails verhindert `trial_reminders`, nicht
 * der Zeitgeber – auch zwei Instanzen gleichzeitig wären unbedenklich.
 *
 * Aus mit TESTPHASE_LAUF=aus.
 */
import { datenbank } from '../organisation/datenbank.ts';
import { scalewayVersand, versandKonfigAus } from '../mail/versand.ts';
import { testphaseLauf } from './erinnerungen.ts';

const STUNDE_MS = 60 * 60 * 1000;

declare global {
  var lernpfadeTestphaseLauf: ReturnType<typeof setInterval> | undefined;
}

export function starteTestphaseLauf(): void {
  if (globalThis.lernpfadeTestphaseLauf || process.env.TESTPHASE_LAUF === 'aus') return;
  const db = datenbank();
  if (!db) return;
  const konfig = versandKonfigAus(process.env);
  const versand = konfig ? scalewayVersand(konfig) : null;
  const basis = (process.env.HUB_URL ?? '').trim().replace(/\/+$/, '');

  const lauf = async (): Promise<void> => {
    try {
      const ergebnis = await testphaseLauf(db, versand, basis);
      console.log(JSON.stringify({ level: 'info', message: 'testphase_lauf', bereich: 'abrechnung', ...ergebnis }));
    } catch (fehler) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'testphase_lauf_fehlgeschlagen',
          bereich: 'abrechnung',
          fehler: fehler instanceof Error ? fehler.name : 'unbekannt',
        }),
      );
    }
  };

  globalThis.lernpfadeTestphaseLauf = setInterval(() => void lauf(), STUNDE_MS);
  globalThis.lernpfadeTestphaseLauf.unref?.();
  // Erster Lauf kurz nach dem Start, damit ein Ausrollen keinen Tag verschiebt.
  setTimeout(() => void lauf(), 60_000).unref?.();
}
