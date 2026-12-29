import { leseSchritt } from '@/lib/learning-stage';

/**
 * Wo eine Lektion weitergeht, wenn die Adresse keinen Schritt nennt.
 *
 * Gemerkt wird `schritt-<nummer>`. Stände aus der Zeit vor der Lernbühne
 * tragen noch den Namen eines Abschnitts der langen Seite; auch sie führen an
 * die richtige Stelle. Wer eine abgeschlossene Lektion noch einmal öffnet,
 * liest sie von vorn.
 */

const ABSCHNITT_VON_FRUEHER: Readonly<Record<string, number>> = { beispiel: 2, aufgaben: 3 };

export function anfangsSchritt(
  progress: { state: string; lastSection: string },
  gesamt: number,
): number {
  if (progress.state === 'COMPLETED') return 1;
  const nummer = /^schritt-(\d+)$/.exec(progress.lastSection)?.[1];
  if (nummer) return leseSchritt(nummer, gesamt) ?? 1;
  if (progress.lastSection === 'reflexion') return gesamt;
  return Math.min(ABSCHNITT_VON_FRUEHER[progress.lastSection] ?? 1, gesamt);
}
