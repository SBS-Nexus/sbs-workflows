/**
 * E7.5a — Angebot für Unternehmen (docs/E7-PLAN.md, Abschnitt 12). Reine
 * Logik ohne Stripe, Mail und Datenbank.
 *
 * Ab 50 Lernenden gibt es kein Abo zum Selbstbuchen, sondern ein Angebot:
 * Jahresvertrag, Preis je Platz ab 9 € (Mengenpreis), Kauf auf Rechnung mit
 * Zahlungsziel 30 Tage und auf Wunsch Bestellnummer. Die Anfrage kommt aus
 * dem Hub; das Angebot erstellt SBS Deutschland bei Stripe. Nimmt der Kunde
 * es an, entsteht dort das Abo, und die Webhooks schalten es frei wie beim
 * Team-Abo.
 */
import { UNTERNEHMEN } from '../preise/preise.ts';
import { pruefeRechnungsdaten, type Rechnungsdaten } from './steuer.ts';

/** Obergrenze gegen Tippfehler; größere Vorhaben laufen ohnehin über ein Gespräch. */
export const MAX_PLAETZE_ANGEBOT = 10_000;
export const MAX_BESTELLNUMMER = 40;
export const MAX_NACHRICHT = 1000;

export type Angebotsanfrage = {
  plaetze: number;
  rechnung: Rechnungsdaten;
  /** Bestellnummer des Kunden; steht später auf jeder Rechnung. */
  bestellnummer: string | null;
  nachricht: string | null;
};

export type AnfragePruefung = { ok: true; anfrage: Angebotsanfrage } | { ok: false; grund: string };

export type AnfrageEingabe = {
  plaetze: unknown;
  firma: unknown;
  strasse: unknown;
  plz: unknown;
  ort: unknown;
  land: unknown;
  ustId?: unknown;
  bestellnummer?: unknown;
  nachricht?: unknown;
  alsUnternehmen: unknown;
};

const zeile = (wert: unknown): string =>
  typeof wert === 'string' ? wert.normalize('NFC').replace(/\s+/g, ' ').trim() : '';

/** Mehrzeiliger Text: Zeilen bleiben, Steuerzeichen fallen weg. */
function absatz(wert: unknown): string {
  if (typeof wert !== 'string') return '';
  return wert
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function pruefeAngebotsanfrage(eingabe: AnfrageEingabe, belegt: number, kontakt: string): AnfragePruefung {
  const plaetze = Number(eingabe.plaetze);
  const minimum = Math.max(UNTERNEHMEN.abLernende, belegt);
  if (!Number.isInteger(plaetze) || plaetze < minimum || plaetze > MAX_PLAETZE_ANGEBOT) {
    return {
      ok: false,
      grund:
        belegt > UNTERNEHMEN.abLernende
          ? `Bitte fragt mindestens ${minimum} Plätze an; ${belegt} Lernende sind schon dabei.`
          : `Ein Angebot für Unternehmen gibt es ab ${UNTERNEHMEN.abLernende} Plätzen. Für weniger bucht ihr das Team-Abo direkt.`,
    };
  }
  const rechnung = pruefeRechnungsdaten(eingabe, kontakt);
  if (!rechnung.ok) return rechnung;
  const bestellnummer = zeile(eingabe.bestellnummer);
  if (bestellnummer.length > MAX_BESTELLNUMMER) {
    return { ok: false, grund: `Die Bestellnummer hat höchstens ${MAX_BESTELLNUMMER} Zeichen.` };
  }
  const nachricht = absatz(eingabe.nachricht);
  if (nachricht.length > MAX_NACHRICHT) return { ok: false, grund: `Die Nachricht hat höchstens ${MAX_NACHRICHT} Zeichen.` };
  if (eingabe.alsUnternehmen !== true && eingabe.alsUnternehmen !== 'on' && eingabe.alsUnternehmen !== '1') {
    return { ok: false, grund: 'Das Angebot gibt es nur für Unternehmen und Organisationen. Bitte bestätigt das.' };
  }
  return {
    ok: true,
    anfrage: { plaetze, rechnung: rechnung.daten, bestellnummer: bestellnummer || null, nachricht: nachricht || null },
  };
}

/** Was in der Mail an SBS Deutschland steht, als Zeilen (Text und HTML entstehen daraus). */
export function anfrageZeilen(daten: {
  organisation: string;
  kuerzel: string;
  adresse: string;
  anfrage: Angebotsanfrage;
  person: { name: string; email: string | null };
  testmodus: boolean;
}): { betreff: string; zeilen: ReadonlyArray<readonly [string, string]> } {
  const { anfrage: a, person } = daten;
  const r = a.rechnung;
  return {
    betreff: `${daten.testmodus ? '[Testmodus] ' : ''}Angebotsanfrage: ${daten.organisation}, ${a.plaetze} Plätze`,
    zeilen: [
      ['Organisation', `${daten.organisation} (${daten.kuerzel})`],
      ['Seite', daten.adresse],
      ['Plätze für Lernende', String(a.plaetze)],
      ['Firma', r.firma],
      ['Anschrift', `${r.strasse}, ${r.plz} ${r.ort}, ${r.land}`],
      ['USt-IdNr.', r.ustId ?? '–'],
      ['Umsatzsteuer', r.steuerfall === 'inland' ? '19 %' : 'Reverse Charge (laut VIES gültig)'],
      ['Bestellnummer', a.bestellnummer ?? '–'],
      ['Angefragt von', person.email ? `${person.name} <${person.email}>` : person.name],
      ['Nachricht', a.nachricht ?? '–'],
    ],
  };
}
