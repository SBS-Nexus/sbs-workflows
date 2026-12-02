/**
 * E7.4a — Prüfung einer USt-IdNr. über VIES, die Schnittstelle der
 * EU-Kommission (REST, ohne Schlüssel).
 *
 * Fragt SBS Deutschland mit der eigenen USt-IdNr. an, liefert VIES eine
 * Abfragekennung (`requestIdentifier`). Sie ist der Nachweis, dass die
 * Nummer am Tag der Bestellung gültig war, und damit die Grundlage für die
 * Rechnung ohne Umsatzsteuer (Reverse Charge).
 *
 * VIES fällt für einzelne Länder öfter aus. Dann bestellt niemand ohne
 * Prüfung, sondern bekommt die Bitte, es später noch einmal zu versuchen.
 */

export type UstPruefErgebnis =
  | { status: 'gueltig'; kennung: string | null }
  | { status: 'ungueltig' }
  | { status: 'nicht_erreichbar' };

export interface UstPruefung {
  /** `ustId` mit Vorsatz (etwa `ATU12345678`, Griechenland `EL…`), schon im Format geprüft. */
  pruefe(ustId: string): Promise<UstPruefErgebnis>;
}

export const VIES_STANDARD = 'https://ec.europa.eu/taxation_customs/vies/rest-api';

type Antwort = {
  valid?: unknown;
  requestIdentifier?: unknown;
  actionSucceed?: unknown;
  errorWrappers?: Array<{ error?: unknown }>;
};

function basisAus(basis: string | undefined): string {
  if (!basis) return VIES_STANDARD;
  const url = new URL(basis);
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error('VIES_API_BASIS ist nur für eine lokale Attrappe gedacht.');
  }
  return basis.replace(/\/+$/, '');
}

/** Nur der Fehlercode, nie die Nummer: Sie gehört zu einem Kunden. */
function melde(fehler: string): void {
  console.warn(
    JSON.stringify({ ts: new Date().toISOString(), level: 'warn', message: 'vies_nicht_erreichbar', bereich: 'abrechnung', fehler }),
  );
}

export function viesPruefung(einstellung: {
  /** Unsere USt-IdNr. als anfragende Stelle, etwa `DE345927327`. */
  anfragendeUstId: string;
  basis?: string;
  abruf?: typeof fetch;
  fristMs?: number;
}): UstPruefung {
  const basis = basisAus(einstellung.basis);
  const abruf = einstellung.abruf ?? fetch;
  const frist = einstellung.fristMs ?? 8_000;
  const anfragend = einstellung.anfragendeUstId;

  return {
    async pruefe(ustId) {
      let antwort: Antwort;
      try {
        const r = await abruf(`${basis}/check-vat-number`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            countryCode: ustId.slice(0, 2),
            vatNumber: ustId.slice(2),
            requesterMemberStateCode: anfragend.slice(0, 2),
            requesterNumber: anfragend.slice(2),
          }),
          signal: AbortSignal.timeout(frist),
          redirect: 'error',
        });
        if (!r.ok) {
          melde(`http_${r.status}`);
          return { status: 'nicht_erreichbar' };
        }
        antwort = (await r.json()) as Antwort;
      } catch (fehler) {
        melde(fehler instanceof Error ? fehler.name : 'unbekannt');
        return { status: 'nicht_erreichbar' };
      }

      if (antwort.valid === true) {
        const kennung = typeof antwort.requestIdentifier === 'string' && antwort.requestIdentifier.trim() ? antwort.requestIdentifier.trim() : null;
        return { status: 'gueltig', kennung };
      }
      if (antwort.valid === false) return { status: 'ungueltig' };
      const code = typeof antwort.errorWrappers?.[0]?.error === 'string' ? antwort.errorWrappers[0].error : 'unbekannt';
      // INVALID_INPUT: Die Nummer hat für dieses Land nicht das richtige Format.
      if (code === 'INVALID_INPUT') return { status: 'ungueltig' };
      melde(code);
      return { status: 'nicht_erreichbar' };
    },
  };
}
