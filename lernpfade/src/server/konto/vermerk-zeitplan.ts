import 'server-only';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { datenbank } from '../organisation/datenbank.ts';
import { protokoll } from './protokoll.ts';
import { abgelaufeneVermerkeLoeschen } from './sperrliste.ts';

/**
 * E05B: Sperrvermerke bleiben höchstens 31 Tage nach dem letzten Ereignis
 * (`sperrliste.ts`). Beim Eintragen fallen alte weg, aber kommt kein neues
 * Ereignis, bliebe ein Vermerk sonst liegen. Darum räumt der Hub stündlich
 * selbst auf, wie beim Testphasen-Lauf (`abrechnung/zeitplan.ts`): Er läuft
 * auf Railway ohnehin durchgehend. Mehrere Instanzen stören nicht, Löschen
 * ist idempotent. Gestartet aus `register()` in `src/instrumentation.ts`.
 */

export const STUNDE_MS = 60 * 60 * 1000;
/** Erster Lauf kurz nach dem Start, damit kein Ausrollen eine Stunde verschiebt. */
export const ERSTER_LAUF_MS = 60_000;

declare global {
  var lernpfadeVermerkLauf: (() => void) | undefined;
}

/**
 * Ein Lauf: löscht abgelaufene Vermerke und protokolliert die Anzahl. Ein
 * Fehler landet nur im Protokoll (ohne Person); der Prozess läuft weiter.
 */
export function vermerkLauf(db: PrismaClient, jetzt: () => Date = () => new Date()) {
  return async (): Promise<void> => {
    try {
      const { count } = await abgelaufeneVermerkeLoeschen(db, jetzt());
      protokoll('hub-konto-ereignis', 'info', 'Abgelaufene Sperrvermerke gelöscht', { anzahl: count });
    } catch (fehler) {
      protokoll('hub-konto-ereignis', 'error', 'Sperrvermerke nicht aufgeräumt', {
        errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
      });
    }
  };
}

/**
 * Plant `lauf` einmal nach {@link ERSTER_LAUF_MS} und danach alle `abstandMs`.
 * Die Zeitgeber halten den Prozess nicht am Leben (`unref`). Gibt das Anhalten
 * zurück.
 */
export function planeRegelmaessig(lauf: () => Promise<void>, abstandMs: number): () => void {
  const wiederholt = setInterval(() => void lauf(), abstandMs);
  wiederholt.unref?.();
  const erster = setTimeout(() => void lauf(), ERSTER_LAUF_MS);
  erster.unref?.();
  return () => {
    clearInterval(wiederholt);
    clearTimeout(erster);
  };
}

/** Wie {@link planeRegelmaessig}, jede Stunde. */
export function planeStuendlich(lauf: () => Promise<void>): () => void {
  return planeRegelmaessig(lauf, STUNDE_MS);
}

/** Startet das Aufräumen einmal je Prozess, nur mit Datenbank. */
export function starteVermerkLauf(): void {
  if (globalThis.lernpfadeVermerkLauf) return;
  const db = datenbank();
  if (!db) return;
  globalThis.lernpfadeVermerkLauf = planeStuendlich(vermerkLauf(db));
}
