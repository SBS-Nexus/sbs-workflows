/**
 * Sicherheitsbremse für den Aufbewahrungslauf (E6.5).
 *
 * Das eigentliche Risiko des Laufs ist keine kaputte Abfrage, sondern eine
 * falsch gesetzte Frist: `ATTEMPT_RETENTION_DAYS=3` statt `365` ist eine
 * gültige Zahl, kommt durch jede Prüfung in `env.ts` und löscht trotzdem fast
 * den ganzen Lernverlauf. Im Normalbetrieb fällt täglich nur ein kleiner Teil
 * aus der Frist. Eine große Menge ist deshalb ein Anlass nachzusehen, kein
 * Anlass zu löschen.
 *
 * Wie der Lauf selbst ohne Prisma und ohne `server-only`, damit die Grenze auf
 * der Unit-Ebene prüfbar bleibt.
 */

/** Höchster Anteil einer Datenart, den ein Lauf ohne Bestätigung löscht. */
export const MAX_LOESCHANTEIL = 0.1;

/**
 * Bis zu dieser Menge greift die Bremse nicht. In einer kleinen Tabelle macht
 * schon ein einzelner Lerntag mehr als zehn Prozent aus; ohne diese Schwelle
 * bliebe der Lauf dort ständig stehen.
 */
export const FREIE_LOESCHMENGE = 50;

/**
 * Eine ausdrückliche Freigabe für genau eine Regel.
 *
 * Sie gilt nur für die genannte Frist und nur bis zur genannten Menge. Bleibt
 * sie versehentlich stehen, deckt sie eine später falsch gesetzte Frist nicht
 * mit ab.
 */
export interface RetentionConfirmation {
  ruleId: string;
  retentionDays: number;
  maxRows: number;
}

/** Nur der Name erscheint im Protokoll, siehe `errorType` in `types.ts`. */
export class RetentionLimitExceededError extends Error {
  override readonly name = 'RetentionLimitExceededError';
}

/** Ist die Menge so groß, dass sie eine Bestätigung braucht? */
export function ueberschreitetLoeschgrenze(candidateCount: number, totalCount: number): boolean {
  if (candidateCount <= FREIE_LOESCHMENGE) return false;
  // Verneint statt `>`: Liefert eine Regel als Gesamtzahl `NaN`, greift die
  // Bremse, statt still offen zu stehen.
  return !(candidateCount <= totalCount * MAX_LOESCHANTEIL);
}

/** Deckt eine der Bestätigungen genau diese Regel, Frist und Menge ab? */
export function istBestaetigt(
  confirmations: readonly RetentionConfirmation[],
  ruleId: string,
  retentionDays: number,
  candidateCount: number,
): boolean {
  return confirmations.some(
    (c) => c.ruleId === ruleId && c.retentionDays === retentionDays && candidateCount <= c.maxRows,
  );
}

const EINTRAG = /^([A-Z][A-Z_]*):([1-9]\d{0,3}):([1-9]\d{0,8})$/;

/**
 * Liest `RETENTION_CONFIRM`: `REGEL:TAGE:HÖCHSTZAHL`, mehrere durch Komma.
 * Leer heißt keine Bestätigung, `null` heißt unlesbar.
 */
export function parseRetentionConfirmations(value: string): RetentionConfirmation[] | null {
  if (value.trim() === '') return [];

  const bestaetigungen: RetentionConfirmation[] = [];
  for (const eintrag of value.split(',')) {
    const treffer = EINTRAG.exec(eintrag.trim());
    if (!treffer) return null;
    const [, ruleId = '', tage, menge] = treffer;
    bestaetigungen.push({ ruleId, retentionDays: Number(tage), maxRows: Number(menge) });
  }
  return bestaetigungen;
}
