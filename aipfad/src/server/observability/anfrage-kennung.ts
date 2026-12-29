/**
 * E06 — Anfrage-Kennung.
 *
 * Der Proxy vergibt jeder Anfrage eine neue Kennung, reicht sie unter
 * `x-request-id` an den Server weiter und schreibt sie als `X-Request-Id` in
 * die Antwort. Jede Protokollzeile, die während der Anfrage entsteht, trägt
 * sie als `requestId`. So lassen sich alle Zeilen einer Anfrage finden, und
 * wer einen Fehler meldet, kann die Kennung aus der Antwort nennen.
 *
 * Die Kennung sagt nichts über die Person: 16 Hexadezimalzeichen aus einer
 * zufälligen UUID, 60 Bit Zufall. Was der Client unter `x-request-id`
 * mitschickt, überschreibt der Proxy. Sonst ließen sich fremde Zeilen unter
 * einer bekannten Kennung einschleusen.
 *
 * Dieses Modul hat keine Abhängigkeit zu Next.js, damit der Proxy es nutzen
 * kann. Das Lesen der Kennung im Server steht in `anfrage.ts`.
 */

export const ANFRAGE_KOPF = 'x-request-id';

const MUSTER = /^[0-9a-f]{16}$/;

export function erzeugeAnfrageKennung(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 16);
}

/** Die Kennung, wenn sie die Form des Proxys hat, sonst `undefined`. */
export function gueltigeAnfrageKennung(wert: string | null | undefined): string | undefined {
  return typeof wert === 'string' && MUSTER.test(wert) ? wert : undefined;
}

/**
 * Die Kennung aus den Kopfzeilen einer Anfrage. Fehlt sie oder hat sie eine
 * fremde Form, entsteht eine neue. Das betrifft nur Aufrufe, die nicht durch
 * den Proxy gingen, etwa in Tests.
 */
export function anfrageKennungAus(koepfe: Pick<Headers, 'get'>): string {
  return gueltigeAnfrageKennung(koepfe.get(ANFRAGE_KOPF)) ?? erzeugeAnfrageKennung();
}
