'use client';

import { useEffect } from 'react';
import {
  readReduceMotion,
  readTheme,
  setReduceMotion,
  setTheme,
} from '@/lib/preferences/appearance';

/**
 * Überträgt die am Konto gespeicherte Darstellung auf dieses Gerät.
 *
 * KANONISCH ist `docs/learning-shell/appearance-sync.tsx`; jede App führt eine
 * bytegleiche Kopie (geprüft von `scripts/check-learning-shell.mjs`).
 *
 * **Das Konto gewinnt.** Wer die Bewegungsreduktion eingeschaltet hat, hat das
 * als Person getan und nicht als Browser. Sie soll auf ein neues Gerät folgen,
 * statt dort wieder aus zu sein. Kennt das Gerät die Einstellung schon,
 * passiert nichts.
 */
export function AppearanceSync({
  theme,
  reduceMotion,
}: {
  /** Wert aus der Datenbank. Alles außer „light" und „dark" gilt als System. */
  theme: string;
  reduceMotion: boolean;
}): null {
  useEffect(() => {
    const wanted = theme === 'light' || theme === 'dark' ? theme : 'system';
    if (readTheme() !== wanted) setTheme(wanted);
    if (readReduceMotion() !== reduceMotion) setReduceMotion(reduceMotion);
  }, [theme, reduceMotion]);

  return null;
}
