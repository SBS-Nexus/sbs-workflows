/**
 * E7.4a — Rechnungsdaten und Umsatzsteuer (docs/E7-PLAN.md, Abschnitt 11).
 * Reine Logik ohne Stripe, VIES und Datenbank.
 *
 * Stufe B2B, Verkäufer SBS Deutschland mit Sitz in Deutschland:
 *
 * - **Sitz in Deutschland:** 19 % Umsatzsteuer. Die USt-IdNr. ist freiwillig.
 * - **Sitz in einem anderen EU-Land:** nur mit gültiger USt-IdNr. Die
 *   Rechnung geht ohne Umsatzsteuer, die Steuer schuldet der Kunde
 *   (Reverse Charge: Ort der Leistung nach § 3a Abs. 2 UStG, Art. 196
 *   MwStSystRL). Auf die Rechnung gehören dann der Hinweis
 *   „Steuerschuldnerschaft des Leistungsempfängers“ und die USt-IdNr.
 *   beider Seiten (§ 14a Abs. 1 UStG). Gültig heißt: Das Format passt hier,
 *   und VIES bestätigt die Nummer.
 * - **Sitz außerhalb der EU:** online noch nicht. Das klären wir vor dem
 *   ersten solchen Verkauf (Abschnitt 6).
 */

/** EU-Länder nach ISO 3166-1, mit dem Vorsatz der USt-IdNr. (Griechenland: EL). */
export const EU_LAENDER = {
  BE: { name: 'Belgien', vorsatz: 'BE', muster: /^[01]\d{9}$/ },
  BG: { name: 'Bulgarien', vorsatz: 'BG', muster: /^\d{9,10}$/ },
  DK: { name: 'Dänemark', vorsatz: 'DK', muster: /^\d{8}$/ },
  DE: { name: 'Deutschland', vorsatz: 'DE', muster: /^\d{9}$/ },
  EE: { name: 'Estland', vorsatz: 'EE', muster: /^\d{9}$/ },
  FI: { name: 'Finnland', vorsatz: 'FI', muster: /^\d{8}$/ },
  FR: { name: 'Frankreich', vorsatz: 'FR', muster: /^[0-9A-HJ-NP-Z]{2}\d{9}$/ },
  GR: { name: 'Griechenland', vorsatz: 'EL', muster: /^\d{9}$/ },
  IE: { name: 'Irland', vorsatz: 'IE', muster: /^(\d{7}[A-W][A-I]?|\d[A-Z+*]\d{5}[A-W])$/ },
  IT: { name: 'Italien', vorsatz: 'IT', muster: /^\d{11}$/ },
  HR: { name: 'Kroatien', vorsatz: 'HR', muster: /^\d{11}$/ },
  LV: { name: 'Lettland', vorsatz: 'LV', muster: /^\d{11}$/ },
  LT: { name: 'Litauen', vorsatz: 'LT', muster: /^(\d{9}|\d{12})$/ },
  LU: { name: 'Luxemburg', vorsatz: 'LU', muster: /^\d{8}$/ },
  MT: { name: 'Malta', vorsatz: 'MT', muster: /^\d{8}$/ },
  NL: { name: 'Niederlande', vorsatz: 'NL', muster: /^\d{9}B\d{2}$/ },
  AT: { name: 'Österreich', vorsatz: 'AT', muster: /^U\d{8}$/ },
  PL: { name: 'Polen', vorsatz: 'PL', muster: /^\d{10}$/ },
  PT: { name: 'Portugal', vorsatz: 'PT', muster: /^\d{9}$/ },
  RO: { name: 'Rumänien', vorsatz: 'RO', muster: /^[1-9]\d{1,9}$/ },
  SE: { name: 'Schweden', vorsatz: 'SE', muster: /^\d{10}01$/ },
  SK: { name: 'Slowakei', vorsatz: 'SK', muster: /^\d{10}$/ },
  SI: { name: 'Slowenien', vorsatz: 'SI', muster: /^\d{8}$/ },
  ES: { name: 'Spanien', vorsatz: 'ES', muster: /^[0-9A-Z]\d{7}[0-9A-Z]$/ },
  CZ: { name: 'Tschechien', vorsatz: 'CZ', muster: /^\d{8,10}$/ },
  HU: { name: 'Ungarn', vorsatz: 'HU', muster: /^\d{8}$/ },
  CY: { name: 'Zypern', vorsatz: 'CY', muster: /^\d{8}[A-Z]$/ },
} as const satisfies Record<string, { name: string; vorsatz: string; muster: RegExp }>;

export type EuLand = keyof typeof EU_LAENDER;

/** Für die Auswahl im Formular: Deutschland zuerst, dann alphabetisch. */
export const LAENDER_AUSWAHL: ReadonlyArray<{ code: EuLand; name: string }> = [
  { code: 'DE', name: EU_LAENDER.DE.name },
  ...(Object.entries(EU_LAENDER) as Array<[EuLand, (typeof EU_LAENDER)[EuLand]]>)
    .filter(([code]) => code !== 'DE')
    .map(([code, land]) => ({ code, name: land.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de')),
];

export function istEuLand(code: string): code is EuLand {
  return Object.hasOwn(EU_LAENDER, code);
}

/** `inland`: 19 % Umsatzsteuer. `reverse_charge`: ohne Umsatzsteuer, nach VIES-Prüfung. */
export type Steuerfall = 'inland' | 'reverse_charge';

export function steuerfallFuer(land: EuLand): Steuerfall {
  return land === 'DE' ? 'inland' : 'reverse_charge';
}

/**
 * Hinweis auf jeder Rechnung ohne Umsatzsteuer, auf Deutsch und Englisch,
 * weil die Rechnung ins Ausland geht. Stripe druckt ihn in die Fußzeile.
 */
export const REVERSE_CHARGE_HINWEIS =
  'Steuerschuldnerschaft des Leistungsempfängers (Reverse Charge, Art. 196 MwStSystRL). ' +
  'Reverse charge: VAT to be accounted for by the recipient (Art. 196 Council Directive 2006/112/EC).';

export type Rechnungsdaten = {
  firma: string;
  strasse: string;
  plz: string;
  ort: string;
  land: EuLand;
  /** Mit Vorsatz, ohne Leerzeichen, groß geschrieben; `null`, wenn keine angegeben ist. */
  ustId: string | null;
  steuerfall: Steuerfall;
};

export type RechnungsdatenPruefung = { ok: true; daten: Rechnungsdaten } | { ok: false; grund: string };

const text = (wert: unknown): string =>
  typeof wert === 'string' ? wert.normalize('NFC').replace(/\s+/g, ' ').trim() : '';

/** USt-IdNr. ohne Leerzeichen, Punkte und Bindestriche, groß geschrieben. */
export function ustIdBereinigt(wert: unknown): string {
  return typeof wert === 'string' ? wert.replace(/[\s.\-]+/g, '').toUpperCase() : '';
}

/** Passt die USt-IdNr. zum Land, im Format dieses Landes? */
export function ustIdPasst(ustId: string, land: EuLand): boolean {
  const { vorsatz, muster } = EU_LAENDER[land];
  return ustId.startsWith(vorsatz) && muster.test(ustId.slice(vorsatz.length));
}

/**
 * Prüft die Angaben für die Rechnung. Die VIES-Abfrage für `reverse_charge`
 * folgt danach im Dienst; hier wird nur das Format geprüft.
 */
export function pruefeRechnungsdaten(
  eingabe: { firma: unknown; strasse: unknown; plz: unknown; ort: unknown; land: unknown; ustId?: unknown },
  kontakt: string,
): RechnungsdatenPruefung {
  const firma = text(eingabe.firma);
  if (firma.length < 2 || firma.length > 120) return { ok: false, grund: 'Bitte gebt den Namen eures Unternehmens an.' };
  const land = text(eingabe.land).toUpperCase();
  if (!istEuLand(land)) {
    return {
      ok: false,
      grund: `Online bestellen können bisher Unternehmen mit Sitz in der EU. Für andere Länder schreibt uns bitte an ${kontakt}.`,
    };
  }
  const strasse = text(eingabe.strasse);
  if (strasse.length < 3 || strasse.length > 120) return { ok: false, grund: 'Bitte gebt Straße und Hausnummer an.' };
  const plz = text(eingabe.plz).toUpperCase();
  const plzOk = land === 'DE' ? /^\d{5}$/.test(plz) : /^[0-9A-Z][0-9A-Z -]{1,9}$/.test(plz);
  if (!plzOk) return { ok: false, grund: land === 'DE' ? 'Die Postleitzahl hat fünf Ziffern.' : 'Bitte gebt die Postleitzahl an.' };
  const ort = text(eingabe.ort);
  if (ort.length < 2 || ort.length > 80) return { ok: false, grund: 'Bitte gebt den Ort an.' };

  const steuerfall = steuerfallFuer(land);
  const ustRoh = ustIdBereinigt(eingabe.ustId);
  const { name, vorsatz } = EU_LAENDER[land];
  if (!ustRoh && steuerfall === 'reverse_charge') {
    return {
      ok: false,
      grund: `Für Unternehmen in ${name} brauchen wir eure USt-IdNr. Die Rechnung geht dann ohne Umsatzsteuer (Reverse Charge).`,
    };
  }
  if (ustRoh && !ustIdPasst(ustRoh, land)) {
    return {
      ok: false,
      grund: `Die USt-IdNr. passt nicht zu ${name}. Sie beginnt mit ${vorsatz}, danach folgt die Nummer ohne Leerzeichen.`,
    };
  }
  return { ok: true, daten: { firma, strasse, plz, ort, land, ustId: ustRoh || null, steuerfall } };
}
