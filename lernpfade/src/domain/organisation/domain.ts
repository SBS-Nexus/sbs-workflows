/**
 * E5.4 — Beitritt per Domain (docs/E5-PLAN.md, Abschnitt 8). Reine Logik.
 *
 * Eine Organisation bestätigt eine Domain über einen TXT-Eintrag im DNS. Danach
 * kann jede Person mit einer **bestätigten** Adresse genau dieser Domain
 * beitreten, als Lernende und nur, solange Plätze frei sind. Subdomains zählen
 * nicht mit; wer `vertrieb.firma.de` will, bestätigt sie eigens.
 *
 * Domains von Freemail-Anbietern und die eigenen Domains der Plattform lassen
 * sich nicht beanspruchen: Sonst könnte eine Organisation alle Nutzenden von
 * gmx.de oder gmail.com einsammeln.
 */

/** Name des TXT-Eintrags unterhalb der Domain. Eigene Unterdomain, damit der TXT-Satz der Domain selbst unberührt bleibt. */
export const TXT_PRAEFIX = '_lernpfade-verifizierung';
const TXT_WERT_PRAEFIX = 'lernpfade-verifizierung=';

/** Höchstens so viele Domains je Organisation. */
export const DOMAINS_MAX = 10;

const GESPERRT = new Set([
  // Eigene Domains der Plattform.
  'lernpfade.net',
  'pythonpfad.de',
  'sqlpfad.de',
  'aipfad.de',
  // Freemail und große Postfachanbieter.
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'outlook.de',
  'hotmail.com',
  'hotmail.de',
  'live.com',
  'live.de',
  'msn.com',
  'yahoo.com',
  'yahoo.de',
  'ymail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'aol.de',
  'gmx.de',
  'gmx.net',
  'gmx.at',
  'gmx.ch',
  'gmx.com',
  'web.de',
  't-online.de',
  'freenet.de',
  'arcor.de',
  'online.de',
  'email.de',
  'mail.de',
  'posteo.de',
  'posteo.net',
  'mailbox.org',
  'protonmail.com',
  'proton.me',
  'pm.me',
  'tutanota.com',
  'tutanota.de',
  'tuta.io',
  'tuta.com',
  'zoho.com',
  'yandex.com',
  'yandex.ru',
  'mail.ru',
  'mail.com',
  'gmx.org',
  'vodafone.de',
  'kabelmail.de',
]);

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

export type DomainPruefung = { ok: true; domain: string } | { ok: false; grund: string };

/**
 * Domain aus einer Eingabe: klein, ohne „@“, Protokoll, Pfad und Punkt am Ende;
 * Umlautdomains in Punycode. Mindestens zwei Teile, Endung aus Buchstaben.
 */
export function pruefeDomain(eingabe: unknown): DomainPruefung {
  if (typeof eingabe !== 'string' || !eingabe.trim()) return { ok: false, grund: 'Bitte gib eine Domain ein, etwa firma.de.' };
  let roh = eingabe.trim().toLowerCase();
  if (roh.includes('@')) roh = roh.slice(roh.lastIndexOf('@') + 1);
  roh = roh.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').split(/[/?#]/)[0] ?? '';
  roh = roh.replace(/\.$/, '');
  let domain: string;
  try {
    domain = new URL(`http://${roh}`).hostname;
  } catch {
    return { ok: false, grund: 'Das sieht nicht wie eine Domain aus. Beispiel: firma.de' };
  }
  const teile = domain.split('.');
  if (
    domain.length > 253 ||
    teile.length < 2 ||
    !teile.every((t) => LABEL.test(t)) ||
    !/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(teile[teile.length - 1] ?? '')
  ) {
    return { ok: false, grund: 'Das sieht nicht wie eine Domain aus. Beispiel: firma.de' };
  }
  if (GESPERRT.has(domain)) {
    return {
      ok: false,
      grund: 'Domains von E-Mail-Anbietern für alle und die Domains von Lernpfade lassen sich nicht beanspruchen.',
    };
  }
  return { ok: true, domain };
}

/** Domain einer Adresse, klein; `null` ohne „@“. */
export function domainAusAdresse(adresse: string | null | undefined): string | null {
  if (!adresse) return null;
  const stelle = adresse.lastIndexOf('@');
  if (stelle < 1 || stelle === adresse.length - 1) return null;
  return adresse.slice(stelle + 1).trim().toLowerCase().replace(/\.$/, '');
}

/** Name des TXT-Eintrags für eine Domain. */
export function txtName(domain: string): string {
  return `${TXT_PRAEFIX}.${domain}`;
}

/** Erwarteter Wert des TXT-Eintrags. */
export function txtWert(token: string): string {
  return `${TXT_WERT_PRAEFIX}${token}`;
}

/** Steht unter den gefundenen TXT-Werten genau der erwartete? Leerraum am Rand zählt nicht. */
export function txtPasst(gefunden: readonly string[], token: string): boolean {
  const soll = txtWert(token);
  return gefunden.some((wert) => wert.trim() === soll);
}

export type DomainBeitrittsLage = {
  /** Domain ist bestätigt und der Beitritt eingeschaltet. */
  offen: boolean;
  domain: string;
  organisationGesperrt: boolean;
  schonMitglied: boolean;
  freiePlaetze: number;
};

export type DomainBeitrittsUrteil =
  | { ok: true }
  | { ok: false; grund: 'geschlossen' | 'adresse-unbestaetigt' | 'adresse-falsch' | 'gesperrt' | 'schon-mitglied' | 'voll' };

/**
 * Darf diese Person über die Domain beitreten? Erst die Domain, dann die
 * Person (bestätigte Adresse genau dieser Domain), zuletzt die Plätze.
 */
export function urteileUeberDomainBeitritt(
  lage: DomainBeitrittsLage,
  person: { email: string | null; emailBestaetigt: boolean },
): DomainBeitrittsUrteil {
  if (!lage.offen) return { ok: false, grund: 'geschlossen' };
  if (lage.organisationGesperrt) return { ok: false, grund: 'gesperrt' };
  if (!person.email || !person.emailBestaetigt) return { ok: false, grund: 'adresse-unbestaetigt' };
  if (domainAusAdresse(person.email) !== lage.domain) return { ok: false, grund: 'adresse-falsch' };
  if (lage.schonMitglied) return { ok: false, grund: 'schon-mitglied' };
  if (lage.freiePlaetze <= 0) return { ok: false, grund: 'voll' };
  return { ok: true };
}

export const DOMAIN_BEITRITT_TEXT: Readonly<Record<Exclude<DomainBeitrittsUrteil, { ok: true }>['grund'], string>> = {
  geschlossen: 'Diese Organisation nimmt über ihre Domain gerade niemanden auf.',
  'adresse-unbestaetigt':
    'Bestätige zuerst deine E-Mail-Adresse in deinem Lernpfade-Konto. Danach kannst du beitreten.',
  'adresse-falsch': 'Deine bestätigte Adresse gehört nicht zu dieser Domain.',
  gesperrt: 'Diese Organisation nimmt derzeit niemanden auf.',
  'schon-mitglied': 'Du bist bereits Mitglied dieser Organisation.',
  voll: 'Alle Plätze dieser Organisation sind belegt. Bitte die Verwaltung deiner Organisation um einen freien Platz.',
};
