/**
 * E7.2 — Regeln der Abrechnung (docs/E7-PLAN.md). Reine Logik ohne Stripe
 * und ohne Datenbank.
 *
 * Stufe B2B: nur Unternehmen mit Sitz in der EU. Rechnungsdaten und
 * Umsatzsteuer prüft `steuer.ts` (E7.4a).
 */
import { ANBIETER } from '../../lib/rechtliches.ts';
import { TEAM } from '../preise/preise.ts';
import { pruefeRechnungsdaten, type Rechnungsdaten } from './steuer.ts';

export const ZAHLWEISEN = ['jaehrlich', 'monatlich'] as const;
export type Zahlweise = (typeof ZAHLWEISEN)[number];

/** Schlüssel der Preise bei Stripe (lookup_key), unabhängig von der Preis-ID. */
export const PREIS_SCHLUESSEL: Readonly<Record<Zahlweise, string>> = {
  jaehrlich: 'lernpfade_team_jaehrlich',
  monatlich: 'lernpfade_team_monatlich',
};

export const ZAHLWEISE_NAME: Readonly<Record<Zahlweise, string>> = {
  jaehrlich: 'jährlich',
  monatlich: 'monatlich',
};

export function zahlweiseAusIntervall(intervall: string): Zahlweise | null {
  if (intervall === 'year') return 'jaehrlich';
  if (intervall === 'month') return 'monatlich';
  return null;
}

export type Bestellung = {
  zahlweise: Zahlweise;
  plaetze: number;
  rechnung: Rechnungsdaten;
};

export type BestellPruefung = { ok: true; bestellung: Bestellung } | { ok: false; grund: string };

export type BestellEingabe = {
  zahlweise: unknown;
  plaetze: unknown;
  firma: unknown;
  strasse: unknown;
  plz: unknown;
  ort: unknown;
  land: unknown;
  ustId?: unknown;
  alsUnternehmen: unknown;
};

/**
 * Prüft die Angaben vor dem Checkout. Plätze mindestens so viele wie heute
 * Lernende und mindestens das Minimum des Team-Plans, höchstens dessen
 * Maximum (darüber: Unternehmen auf Angebot). Die VIES-Abfrage folgt im
 * Dienst, nicht hier.
 */
export function pruefeBestellung(eingabe: BestellEingabe, belegt: number): BestellPruefung {
  const zahlweise = ZAHLWEISEN.find((z) => z === eingabe.zahlweise);
  if (!zahlweise) return { ok: false, grund: 'Bitte wähle, ob ihr jährlich oder monatlich zahlt.' };
  const plaetze = Number(eingabe.plaetze);
  const minimum = Math.max(TEAM.minLernende, belegt);
  if (!Number.isInteger(plaetze) || plaetze < minimum || plaetze > TEAM.maxLernende) {
    return {
      ok: false,
      grund:
        belegt > TEAM.minLernende
          ? `Bitte bucht ${minimum} bis ${TEAM.maxLernende} Plätze; ${belegt} Lernende sind schon dabei.`
          : `Bitte bucht ${TEAM.minLernende} bis ${TEAM.maxLernende} Plätze. Für mehr Lernende gibt es ein Angebot für Unternehmen.`,
    };
  }
  const rechnung = pruefeRechnungsdaten(eingabe, ANBIETER.email);
  if (!rechnung.ok) return rechnung;
  if (eingabe.alsUnternehmen !== true && eingabe.alsUnternehmen !== 'on' && eingabe.alsUnternehmen !== '1') {
    return { ok: false, grund: 'Das Team-Abo gibt es nur für Unternehmen und Organisationen. Bitte bestätigt das.' };
  }
  return { ok: true, bestellung: { zahlweise, plaetze, rechnung: rechnung.daten } };
}

export type OrgStatus = 'TRIAL' | 'ACTIVE' | 'SUSPENDED';

/**
 * Organisationsstatus aus dem Stripe-Status des Abos. Gezahlt oder in der
 * Mahnfrist: aktiv. Beendet oder unbezahlt: nur lesen (`SUSPENDED`), nie
 * löschen. Ein Abo, das noch nicht zustande kam (`incomplete`), ändert nichts.
 */
export function orgStatusAusAbo(stripeStatus: string, bisher: OrgStatus): OrgStatus {
  switch (stripeStatus) {
    case 'active':
    case 'trialing':
    case 'past_due':
      return 'ACTIVE';
    case 'canceled':
    case 'unpaid':
    case 'incomplete_expired':
    case 'paused':
      return 'SUSPENDED';
    default:
      return bisher;
  }
}

export const ABO_STATUS_TEXT: Readonly<Record<string, string>> = {
  active: 'aktiv',
  trialing: 'aktiv',
  past_due: 'Zahlung offen',
  unpaid: 'unbezahlt',
  canceled: 'beendet',
  incomplete: 'wird abgeschlossen',
  incomplete_expired: 'nicht zustande gekommen',
  paused: 'pausiert',
};
