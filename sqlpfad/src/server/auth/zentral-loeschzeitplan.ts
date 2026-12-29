import 'server-only';
import { loeschlaufTrocken } from '@/server/auth/zentral-loeschung';

/**
 * Täglicher Lauf über gelöschte Konten in Apps ohne eigenen Cron-Dienst
 * (PythonPfad, SQLPfad). Gestartet aus `register()` in
 * `src/instrumentation.ts`. AIPfad ruft `loeschlaufTrocken` stattdessen im
 * vorhandenen Aufbewahrungslauf auf.
 *
 * Er läuft nur, solange der Dienst wach ist. Auf Railway ist der Schlafmodus
 * an; wach hält ihn die Überwachung, die alle drei Minuten anfragt. Für das
 * Zählen genügt das. Bevor der Lauf löscht, braucht er einen Anstoß von
 * außen (E05B, Schritt 3).
 */

/** Erster Lauf kurz nach dem Start, damit kein Ausrollen einen Tag verschiebt. */
export const ERSTER_LAUF_MS = 60_000;
export const ABSTAND_MS = 24 * 60 * 60 * 1000;

declare global {
  var kontoLoeschlaufGeplant: boolean | undefined;
}

/** Plant den Lauf einmal je Prozess. Die Zeitgeber halten ihn nicht am Leben. */
export function starteLoeschlauf(): void {
  if (globalThis.kontoLoeschlaufGeplant) return;
  globalThis.kontoLoeschlaufGeplant = true;
  setTimeout(() => void loeschlaufTrocken(), ERSTER_LAUF_MS).unref();
  setInterval(() => void loeschlaufTrocken(), ABSTAND_MS).unref();
}
