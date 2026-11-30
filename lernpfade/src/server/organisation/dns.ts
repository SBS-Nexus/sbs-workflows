/**
 * E5.4 — TXT-Einträge über DNS-over-HTTPS (JSON-Schnittstelle nach RFC 8484,
 * wie Cloudflare und Google sie anbieten).
 *
 * Warum DoH statt `node:dns`: Die Abfrage läuft über HTTPS mit fester Frist,
 * unabhängig vom Resolver der Hosting-Umgebung, und lässt sich in der Strecke
 * gegen eine Attrappe richten (`DOMAIN_DOH_URL`). Gefragt wird nur nach dem
 * TXT-Eintrag der Firmendomain; personenbezogene Daten gehen nicht hinaus.
 */

export const DOH_STANDARD = 'https://cloudflare-dns.com/dns-query';

type FetchLike = (adresse: string, init: RequestInit) => Promise<Response>;

export class DnsFehler extends Error {
  constructor(meldung: string) {
    super(meldung);
    this.name = 'DnsFehler';
  }
}

/** Adresse des DoH-Dienstes: HTTPS, nur für eine lokale Attrappe auch HTTP. */
export function dohAdresse(wert: string | undefined): string {
  if (!wert) return DOH_STANDARD;
  let url: URL;
  try {
    url = new URL(wert);
  } catch {
    return DOH_STANDARD;
  }
  const lokal = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
  if (url.protocol === 'https:' || (url.protocol === 'http:' && lokal)) return url.toString();
  return DOH_STANDARD;
}

/** TXT-Daten aus der Antwort: Ein Eintrag kann in mehrere Zeichenketten zerlegt sein ("a" "b" → ab). */
export function txtAusDaten(daten: string): string {
  const teile = [...daten.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((t) => (t[1] ?? '').replace(/\\(.)/g, '$1'));
  return teile.length > 0 ? teile.join('') : daten;
}

/**
 * Alle TXT-Werte für `name`. Leere Liste, wenn es keine gibt (NXDOMAIN oder
 * keine Antwort). Wirft `DnsFehler`, wenn der Dienst nicht antwortet.
 */
export async function txtEintraege(
  name: string,
  optionen: { adresse?: string; fetchImpl?: FetchLike; fristMs?: number } = {},
): Promise<string[]> {
  const basis = dohAdresse(optionen.adresse);
  const url = new URL(basis);
  url.searchParams.set('name', name);
  url.searchParams.set('type', 'TXT');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), optionen.fristMs ?? 5000);
  try {
    const antwort = await (optionen.fetchImpl ?? fetch)(url.toString(), {
      headers: { accept: 'application/dns-json' },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
    });
    if (!antwort.ok) throw new DnsFehler(`DNS-Abfrage scheiterte (${antwort.status}).`);
    const json = (await antwort.json()) as { Status?: number; Answer?: Array<{ type?: number; data?: string }> };
    // 0 = NOERROR, 3 = NXDOMAIN (Name gibt es nicht): beides heißt „kein passender Eintrag“.
    if (json.Status !== 0 && json.Status !== 3) throw new DnsFehler(`DNS-Abfrage scheiterte (Status ${json.Status}).`);
    return (json.Answer ?? [])
      .filter((a) => a.type === 16 && typeof a.data === 'string')
      .map((a) => txtAusDaten(a.data as string));
  } catch (fehler) {
    if (fehler instanceof DnsFehler) throw fehler;
    throw new DnsFehler('Der DNS-Dienst war nicht erreichbar.');
  } finally {
    clearTimeout(timer);
  }
}
