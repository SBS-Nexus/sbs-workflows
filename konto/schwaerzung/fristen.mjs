// Fristen für Ereignisse bestehender Konten: was nach welcher Zeit verschwindet
// und wann die Zeit beginnt. Reine Funktionen, ohne Datenbank.
//
// Grundlage ist wie in regeln.mjs der Quelltext von ZITADEL v4.20.5
// (internal/command/*_model.go, internal/query/access_token.go,
// internal/query/projection, internal/auth/repository/eventsourcing/handler).
import { OhneRegel, PLATZHALTER, pruefeBekannt } from './regeln.mjs';

/** Tage ab dem Beginn der Frist; Begründung in docs/betrieb/RUNBOOKS.md, R8. */
export const FRISTEN_TAGE = {
  // Ab dem Ersetzen. Der alte Hash hat keinen Zweck mehr, die Woche ist nur Abstand.
  passwortHashes: 7,
  // Ab dem Ende. So lange reichen auch die Protokolle der Dienste zurück, mit
  // denen sich ein fremder Zugriff abgleichen lässt.
  sitzungen: 30,
  token: 30,
  // Ab dem letzten Ereignis. Es gibt keine Person, der die Angaben nützen.
  sitzungenOhnePerson: 7,
  anmeldeanfragen: 7,
};

/** Ereignisarten, in denen ein Passwort-Hash steht. */
export const HASH_ARTEN = [
  'user.human.added',
  'user.human.selfregistered',
  'user.human.password.changed',
  'user.human.password.hash.updated',
];

// Beim Hash ein Platzhalter statt Entfernen: Ob ein Konto ein Passwort hat, liest
// ZITADEL beim Neuaufbau von auth.users3 aus `added` und `changed`, nicht aus
// `hash.updated`. Ohne Angabe dort gälte das Konto als „ohne Passwort“.
const ZIELE = new Map([
  ...HASH_ARTEN.map((art) => [art, { angabe: 'encodedHash', ersatz: PLATZHALTER }]),
  ['session.added', { angabe: 'user_agent' }],
  ['oidc_session.added', { angabe: 'userAgent' }],
  ['auth_request.added', { angabe: 'login_hint' }],
]);

/** Angaben, die in keiner anderen Ereignisart stehen dürfen, sonst blieben sie ohne Frist. */
export const ANGABEN_MIT_FRIST = [
  ...new Set([...ZIELE.values()].map((ziel) => ziel.angabe)),
  // Ältere Schreibweisen von Hash und Gerät; v4.20.5 schreibt sie über die Anmelde-App nicht.
  ...['secret', 'remoteIP', 'acceptLanguage'],
];

/**
 * Hält an, wenn eine Angabe unbekannt ist oder in einer Ereignisart steht, für
 * die es keine Frist gibt. `angabe` ist `null` bei einem Ereignis ohne Inhalt.
 *
 * @throws {OhneRegel}
 */
export function pruefeBestand(art, angabe) {
  pruefeBekannt(art, angabe);
  if (ANGABEN_MIT_FRIST.includes(angabe) && ZIELE.get(art)?.angabe !== angabe) {
    throw new OhneRegel(art, `${angabe} (ohne Frist)`);
  }
}

/** Was an einem fälligen Ereignis zu ändern ist, in der Form von `schwaerze`. `null`: nichts. */
export function kuerze(art, inhalt) {
  for (const angabe of Object.keys(inhalt ?? {})) pruefeBestand(art, angabe);
  const ziel = ZIELE.get(art);
  if (!ziel || !Object.hasOwn(inhalt ?? {}, ziel.angabe)) return null;
  if (ziel.ersatz === undefined) return { weg: [ziel.angabe], ersatz: {} };
  if (['', ziel.ersatz].includes(inhalt[ziel.angabe])) return null;
  return { weg: [], ersatz: { [ziel.angabe]: ziel.ersatz } };
}

/**
 * Der Stand der Daten passt nicht zu dem, was ZITADEL schreibt. Die Meldung ist
 * frei von Werten.
 */
export class Unklar extends Error {}

/**
 * Die Hashes eines Kontos, die ein späterer ersetzt hat, jeweils mit dem
 * Zeitpunkt. Der jüngste fehlt: Er ist das gültige Passwort. Eine Historie, gegen
 * die ZITADEL neue Passwörter prüfte, gibt es in v4.20.5 nicht.
 *
 * @param ereignisse alle Ereignisse des Kontos aus HASH_ARTEN mit Hash, in der
 *   Reihenfolge von `position`
 * @throws {Unklar} wenn nicht feststeht, welcher Hash gilt
 */
export function ersetzteHashes(ereignisse) {
  const hash = (ereignis) => ereignis.inhalt.encodedHash;
  // ZITADEL ordnet je nach Abfrage nach `sequence` oder `position`. Nur wenn
  // beide dasselbe sagen, ist der letzte sicher der gültige.
  const geordnet = ereignisse.every(
    (ereignis, i) => i === 0 || BigInt(ereignisse[i - 1].folge) < BigInt(ereignis.folge),
  );
  if (!geordnet) throw new Unklar('Reihenfolge der Passwort-Hashes nicht eindeutig');
  const gueltig = ereignisse.at(-1);
  if (gueltig && hash(gueltig) === PLATZHALTER) {
    throw new Unklar('Jüngster Passwort-Hash ist ein Platzhalter');
  }
  return ereignisse
    .slice(0, -1)
    .map((ereignis, i) => ({ ereignis, beginn: ereignisse[i + 1].am }))
    .filter(({ ereignis }) => ![PLATZHALTER, hash(gueltig)].includes(hash(ereignis)));
}

/** ZITADEL speichert Dauern in Nanosekunden. */
const plus = (am, nanosekunden) => {
  if (!Number.isFinite(nanosekunden)) throw new Unklar('Dauer nicht lesbar');
  return new Date(am.getTime() + nanosekunden / 1e6);
};
const frueher = (...zeiten) => new Date(Math.min(...zeiten.filter(Boolean)));
const spaeter = (...zeiten) => new Date(Math.max(...zeiten.filter(Boolean)));
const letztes = (ereignisse, ...arten) => ereignisse.findLast((e) => arten.includes(e.art));

/**
 * Wann die Frist einer Sitzung beginnt: mit der Abmeldung oder dem Ablauf, je
 * nachdem, was zuerst kam. `beginn` ist `null`, solange kein Ende feststeht.
 *
 * Ohne geprüfte Person ist niemand angemeldet. Dann zählt das letzte Ereignis,
 * aber nie ein Zeitpunkt vor dem Ablauf.
 */
export function sitzungsfrist(ereignisse) {
  const beendet = letztes(ereignisse, 'session.terminated')?.am;
  const dauer = letztes(ereignisse, 'session.lifetime.set');
  const ablauf = dauer && plus(dauer.am, dauer.inhalt?.lifetime);
  const ende = beendet || ablauf ? frueher(beendet, ablauf) : null;
  return ereignisse.some((e) => e.art === 'session.user.checked')
    ? { gruppe: 'sitzungen', beginn: ende }
    : { gruppe: 'sitzungenOhnePerson', beginn: spaeter(ende, ereignisse.at(-1).am) };
}

/**
 * Wann die Frist für das Gerät an den Token einer App beginnt: wenn weder das
 * Zugriffs- noch das Aktualisierungstoken mehr gilt. Die Sitzung dahinter zählt
 * nicht: ZITADEL erneuert Token auch, wenn sie schon abgelaufen ist.
 */
export function tokenfrist(ereignisse) {
  const enden = [ereignisse[0].am];
  const zugriff = letztes(ereignisse, 'oidc_session.access_token.added');
  if (zugriff) enden.push(plus(zugriff.am, zugriff.inhalt?.lifetime));
  const erstes = letztes(ereignisse, 'oidc_session.refresh_token.added');
  if (erstes) {
    const benutzt = letztes(
      ereignisse,
      'oidc_session.refresh_token.added',
      'oidc_session.refresh_token.renewed',
    );
    enden.push(
      frueher(
        plus(erstes.am, erstes.inhalt?.lifetime),
        plus(benutzt.am, benutzt.inhalt?.idleLifetime),
      ),
    );
  }
  const ende = spaeter(...enden);
  // Der Widerruf des Aktualisierungstokens beendet alles, der des Zugriffstokens nur dieses.
  const widerruf = letztes(ereignisse, 'oidc_session.refresh_token.revoked')?.am;
  return { gruppe: 'token', beginn: widerruf ? frueher(widerruf, ende) : ende };
}

/**
 * Wann die Frist einer Anmeldeanfrage beginnt. `null` bei einer erfolgreichen:
 * Die gehört zu einer Person und verschwindet mit ihrem Konto. Wer sich mit einer
 * älteren Anfrage doch noch anmeldet, braucht `login_hint` nicht, er füllt nur
 * das Feld für den Namen vor.
 */
export function anfragefrist(ereignisse) {
  return ereignisse.some((e) => e.art === 'auth_request.succeeded')
    ? null
    : { gruppe: 'anmeldeanfragen', beginn: ereignisse.at(-1).am };
}

/** Ob die Frist der Gruppe zum Stichtag abgelaufen ist. */
export const faellig = ({ gruppe, beginn }, stichtag) =>
  beginn !== null && beginn.getTime() + FRISTEN_TAGE[gruppe] * 86_400_000 <= stichtag.getTime();
