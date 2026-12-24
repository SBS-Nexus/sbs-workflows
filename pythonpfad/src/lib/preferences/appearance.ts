/**
 * Darstellung im Browser: Farbschema und Bewegungsreduktion.
 *
 * KANONISCH ist `docs/learning-shell/appearance.ts`. Jede App führt eine
 * bytegleiche Kopie unter `src/lib/preferences/appearance.ts`; geprüft von
 * `scripts/check-learning-shell.mjs`.
 *
 * Umgeschaltet wird an mehreren Stellen: Knopf im Kopf, Schnellsuche, Profil.
 * Damit alle dieselbe Wahrheit sehen, liegt der Zustand in einem winzigen
 * Speicher außerhalb von React, den Komponenten über `useSyncExternalStore`
 * lesen. Er muss auch stimmen, wenn ein anderer Tab ihn ändert.
 *
 * Damit beim Laden nicht kurz das falsche Schema aufblitzt, setzt ein kleines
 * Inline-Skript in `src/app/layout.tsx` die Attribute, bevor React startet.
 * Es liest dieselben Schlüssel: `<name der app>-theme` und
 * `<name der app>-reduce-motion`.
 */
import { SHELL_APP_NAME, type ShellApp } from '@/lib/learning-shell';

export type Theme = 'system' | 'light' | 'dark';

export const THEME_LABELS: Record<Theme, string> = {
  system: 'Systemeinstellung',
  light: 'Hell',
  dark: 'Dunkel',
};

/** Was am Konto gespeichert wird, wenn sich die Darstellung ändert. */
export interface AppearanceChange {
  theme?: Theme;
  reduceMotion?: boolean;
}

/** Schlüssel im Speicher des Browsers, je App ein eigener. */
export function appearanceKey(app: ShellApp, was: 'theme' | 'reduce-motion'): string {
  return `${SHELL_APP_NAME[app].toLowerCase()}-${was}`;
}

/**
 * Was gespeichert wird, wenn jemand auf die andere Seite wechselt.
 *
 * Entspricht das Ziel ohnehin dem System, wird keine feste Wahl gespeichert:
 * Wer nur kurz ins Dunkle und wieder zurück wechselt, folgt danach weiter
 * seinem Gerät, statt unbemerkt festgelegt zu sein.
 */
export function themeAfterToggle(dunkelZuSehen: boolean, systemDunkel: boolean): Theme {
  const dunkelGewuenscht = !dunkelZuSehen;
  if (dunkelGewuenscht === systemDunkel) return 'system';
  return dunkelGewuenscht ? 'dark' : 'light';
}

const SYSTEM_DUNKEL = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function key(was: 'theme' | 'reduce-motion'): string {
  const app = document.documentElement.dataset.lpApp;
  return appearanceKey(app === 'python' || app === 'sql' ? app : 'ai', was);
}

/** Speicher lesen und schreiben, ohne an einem gesperrten Speicher zu scheitern. */
function read(name: string): string | null {
  try {
    return window.localStorage.getItem(name);
  } catch {
    return null;
  }
}

function write(name: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(name);
    else window.localStorage.setItem(name, value);
  } catch {
    // Ohne Speicher gilt die Wahl nur für diese Seite. Kein Grund zu scheitern.
  }
}

function applyTheme(theme: Theme): void {
  if (theme === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
}

function applyReduceMotion(an: boolean): void {
  if (an) document.documentElement.setAttribute('data-reduce-motion', 'true');
  else document.documentElement.removeAttribute('data-reduce-motion');
}

/** Abonnement für `useSyncExternalStore`, auch für andere Tabs und das System. */
export function subscribeAppearance(callback: () => void): () => void {
  const onStorage = (event: StorageEvent): void => {
    if (event.key === key('theme')) applyTheme(readTheme());
    if (event.key === key('reduce-motion')) applyReduceMotion(readReduceMotion());
    callback();
  };
  const system = window.matchMedia(SYSTEM_DUNKEL);
  listeners.add(callback);
  window.addEventListener('storage', onStorage);
  system.addEventListener('change', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
    system.removeEventListener('change', callback);
  };
}

export function readTheme(): Theme {
  const stored = read(key('theme'));
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

export function setTheme(theme: Theme): void {
  write(key('theme'), theme === 'system' ? null : theme);
  applyTheme(theme);
  notify();
}

/** Ist gerade Dunkel zu sehen, egal ob gewählt oder vom System? */
export function readDark(): boolean {
  const gewaehlt = document.documentElement.dataset.theme;
  if (gewaehlt === 'dark' || gewaehlt === 'light') return gewaehlt === 'dark';
  return window.matchMedia(SYSTEM_DUNKEL).matches;
}

/** Wechselt auf die andere Seite. Jeder Aufruf ist sofort zu sehen. */
export function toggleTheme(): Theme {
  const next = themeAfterToggle(readDark(), window.matchMedia(SYSTEM_DUNKEL).matches);
  setTheme(next);
  return next;
}

export function readReduceMotion(): boolean {
  return read(key('reduce-motion')) === 'true';
}

/**
 * Bewegungsreduktion setzen.
 *
 * Der Schalter kann die Systemeinstellung nur verschärfen, nie aufheben: Wer
 * im Betriebssystem „Bewegung reduzieren" gewählt hat, bekommt weiterhin
 * ruhige Übergänge, weil die Medienabfrage in `globals.css` unabhängig davon
 * greift.
 */
export function setReduceMotion(an: boolean): void {
  write(key('reduce-motion'), an ? 'true' : null);
  applyReduceMotion(an);
  notify();
}

export function toggleReduceMotion(): boolean {
  const next = !readReduceMotion();
  setReduceMotion(next);
  return next;
}
