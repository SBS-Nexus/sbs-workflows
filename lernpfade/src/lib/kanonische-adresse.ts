/**
 * Eine Adresse für den Hub (02.12.2026, nach E5.6).
 *
 * Der Hub antwortet bei Railway auch unter seiner alten Railway-Adresse
 * (`lernpfade-hub-staging.up.railway.app`). Dort scheitert die Anmeldung:
 * Sie kehrt nach `HUB_URL` zurück, das Zustandscookie liegt aber auf der
 * alten Adresse. Alte Lesezeichen und Links führen deshalb zur Adresse aus
 * `HUB_URL`, mit Pfad und Abfrage.
 *
 * - **Nur genannte Hosts** (`HUB_ALTE_HOSTS`, durch Kommas getrennt). Ohne
 *   Angabe geschieht nichts: lokal, in der CI und bei der Zustandsprüfung
 *   von Railway, die mit eigenem Host anfragt.
 * - **Nur GET und HEAD.** Schreibende Anfragen laufen weiter wie bisher,
 *   statt bei einer Weiterleitung ihren Inhalt zu verlieren.
 * - **307 statt 308:** Eine dauerhafte Weiterleitung merkt sich der Browser
 *   ohne Ablauf. Eine falsch gesetzte Adresse ließe sich dann nicht mehr
 *   zurücknehmen.
 */

export interface Anfrage {
  readonly methode: string;
  /** Kandidaten für den angefragten Host, etwa `x-forwarded-host` und `host`. */
  readonly hosts: ReadonlyArray<string | null | undefined>;
  /** Beginnt mit `/`. */
  readonly pfad: string;
  /** Leer oder mit `?` am Anfang. */
  readonly abfrage: string;
}

export interface Einstellung {
  /** `HUB_ALTE_HOSTS`, etwa `lernpfade-hub-staging.up.railway.app`. */
  readonly alteHosts?: string;
  /** `HUB_URL`, etwa `https://www.lernpfade.net`. */
  readonly basis?: string;
}

/** Hostname ohne Port, klein geschrieben; bei Listen (`a, b`) der erste Eintrag. */
function hostname(wert: string | null | undefined): string | null {
  const erster = wert?.split(',')[0]?.trim().toLowerCase();
  if (!erster) return null;
  try {
    return new URL(`http://${erster}`).hostname;
  } catch {
    return null;
  }
}

/** Die alten Hosts als Menge; leere und unbrauchbare Einträge fallen weg. */
export function alteHostsAus(wert: string | undefined): ReadonlySet<string> {
  const hosts = new Set<string>();
  for (const eintrag of (wert ?? '').split(',')) {
    const name = hostname(eintrag);
    if (name) hosts.add(name);
  }
  return hosts;
}

/** `HUB_URL` als Basis ohne `/` am Ende, oder `null`, wenn sie nicht taugt. */
function basisAus(wert: string | undefined): { basis: string; host: string } | null {
  const roh = wert?.trim();
  if (!roh) return null;
  let url: URL;
  try {
    url = new URL(roh);
  } catch {
    return null;
  }
  if (url.username || url.password || url.search || url.hash) return null;
  const lokal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && lokal)) return null;
  return { basis: `${url.origin}${url.pathname.replace(/\/+$/, '')}`, host: url.hostname };
}

/** Ziel der Weiterleitung, oder `null`: Die Anfrage bleibt, wo sie ist. */
export function kanonischesZiel(anfrage: Anfrage, einstellung: Einstellung): string | null {
  const methode = anfrage.methode.toUpperCase();
  if (methode !== 'GET' && methode !== 'HEAD') return null;

  const alte = alteHostsAus(einstellung.alteHosts);
  if (alte.size === 0) return null;
  const ziel = basisAus(einstellung.basis);
  // Steht die eigene Adresse unter den alten, entstünde eine Schleife.
  if (!ziel || alte.has(ziel.host)) return null;

  const getroffen = anfrage.hosts.some((kandidat) => {
    const name = hostname(kandidat);
    return name !== null && alte.has(name);
  });
  if (!getroffen) return null;

  const pfad = anfrage.pfad.startsWith('/') ? anfrage.pfad : `/${anfrage.pfad}`;
  return `${ziel.basis}${pfad}${anfrage.abfrage}`;
}
