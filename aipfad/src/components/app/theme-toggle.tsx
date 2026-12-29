'use client';

import { useSyncExternalStore } from 'react';
import {
  readDark,
  subscribeAppearance,
  toggleTheme,
  type AppearanceChange,
} from '@/lib/preferences/appearance';

/**
 * Umschalter zwischen Hell und Dunkel im Kopf.
 *
 * KANONISCH ist `docs/learning-shell/theme-toggle.tsx`; jede App führt eine
 * bytegleiche Kopie (geprüft von `scripts/check-learning-shell.mjs`).
 *
 * Zwei Seiten, kein Dreierschritt: Jeder Klick ist sofort zu sehen. Führt er
 * zurück auf das, was das Gerät ohnehin zeigt, gilt wieder das System.
 *
 * Welches Symbol zu sehen ist, entscheidet das CSS. Der Server kennt die Wahl
 * des Geräts nicht, und so gibt es beim Laden trotzdem keinen Sprung.
 */
export function ThemeToggle({
  save,
}: {
  /** Speichert die Wahl am Konto, damit sie auch auf anderen Geräten gilt. */
  save?: (change: AppearanceChange) => Promise<unknown>;
}): React.ReactElement {
  const dark = useSyncExternalStore<boolean | null>(subscribeAppearance, readDark, () => null);

  return (
    <button
      type="button"
      className="lp-shell-action lp-shell-theme"
      title={dark === null ? undefined : `Zu ${dark ? 'Hell' : 'Dunkel'} wechseln`}
      onClick={() => {
        const theme = toggleTheme();
        // Ohne Netz gilt die Wahl eben nur auf diesem Gerät.
        void save?.({ theme }).catch(() => undefined);
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width={20}
        height={20}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="lp-shell-theme-sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1" />
        </g>
        <path
          className="lp-shell-theme-moon"
          d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"
        />
      </svg>
      <span className="lp-shell-hidden">
        Farbschema umschalten{dark === null ? '' : `. Aktuell: ${dark ? 'Dunkel' : 'Hell'}`}
      </span>
    </button>
  );
}
