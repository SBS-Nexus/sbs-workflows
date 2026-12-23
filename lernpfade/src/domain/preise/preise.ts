/**
 * E7 — Preise der Plattform (docs/E7-PLAN.md, entschieden am 30.11.2026).
 *
 * Die eine Quelle für Preisseite und später die Abrechnung (E7.2): Beträge in
 * Cent, netto. Gezählt werden nur Lernende; Admins und Lehrkräfte sind frei
 * (`belegtPlatz` in `src/domain/organisation/regeln.ts`).
 */

export const TEAM = {
  /** Je lernende Person und Monat bei Jahreszahlung. */
  jaehrlichJeMonatCent: 1200,
  /** Je lernende Person und Monat bei monatlicher Zahlung. */
  monatlichCent: 1500,
  minLernende: 3,
  maxLernende: 49,
} as const;

export const UNTERNEHMEN = {
  abLernende: 50,
  /** Untergrenze je lernende Person und Monat, Jahresvertrag, auf Angebot. */
  abJeMonatCent: 900,
} as const;

export const BILDUNG_RABATT_PROZENT = 50;
export const TESTPHASE_TAGE = 30;

const ganz = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const genau = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 });

/** Betrag in Euro, ganze Beträge ohne Nachkommastellen: 1200 → „12 €“, 990 → „9,90 €“. */
export function euro(cent: number): string {
  if (!Number.isInteger(cent) || cent < 0) throw new RangeError('Betrag in ganzen, nicht negativen Cent erwartet');
  return (cent % 100 === 0 ? ganz : genau).format(cent / 100).replace(/ /g, ' ');
}

/** Jahresbetrag je lernende Person bei Jahreszahlung. */
export function jahresbetragCent(jeMonatCent: number): number {
  return jeMonatCent * 12;
}

/** Ersparnis der Jahreszahlung gegenüber monatlich, in ganzen Prozent. */
export function ersparnisProzent(jaehrlichJeMonatCent: number, monatlichCent: number): number {
  return Math.round((1 - jaehrlichJeMonatCent / monatlichCent) * 100);
}

/** Preis mit Bildungsrabatt. */
export function mitBildungsrabatt(cent: number): number {
  return Math.round((cent * (100 - BILDUNG_RABATT_PROZENT)) / 100);
}
