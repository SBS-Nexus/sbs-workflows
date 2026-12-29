// Regeln der Schwärzung: welche Angabe eines Kontoereignisses bleibt, welche
// ersetzt und welche entfernt wird. Reine Funktionen, ohne Datenbank.
//
// Grundlage ist der Quelltext von ZITADEL v4.20.5 (internal/repository/user,
// session, authrequest, oidcsession, sessionlogout). Eine Ereignisart oder
// Angabe, die hier nicht steht, gilt als unbekannt und hält das Werkzeug an:
// Nach einem Update von ZITADEL soll nichts Neues still stehen bleiben.

/** Wie lange ein gelöschtes Konto unverändert bleibt: gleich lang wie der Lernstand in den Apps. */
export const BEDENKZEIT_TAGE = 14;

export const PLATZHALTER = 'geschwaerzt';

/** Eindeutig je Konto und nicht zustellbar (.invalid, RFC 2606). */
export const platzhalterAdresse = (kennung) => `geloescht-${kennung}@konto.invalid`;

/**
 * Ereignisart oder Angabe ohne Regel. Die Meldung nennt die Art und den Namen
 * der Angabe, nie ihren Wert.
 */
export class OhneRegel extends Error {
  constructor(art, angabe) {
    super(angabe === undefined ? `Ereignisart ${art}` : `Angabe ${angabe} in ${art}`);
    this.name = 'OhneRegel';
  }
}

// --- Was mit einer Angabe geschieht ------------------------------------------

const BLEIBT = Symbol('bleibt');
const WEG = Symbol('weg');

// Platzhalter statt Entfernen, wo ZITADEL die Angabe beim Neuaufbau seiner
// Tabellen braucht: Ein Konto ohne Namen und Adresse lässt sich nicht anlegen,
// und ein user.human.profile.changed ohne jede Angabe bricht ab.
const ADRESSE = (_wert, kontext) => platzhalterAdresse(kontext.kennung);
const TEXT = () => PLATZHALTER;
const BYTES = () => Buffer.from(PLATZHALTER).toString('base64');
const SPRACHE = () => 'und';
const NULL = () => 0;
const LEER = () => ({});

/**
 * Kennung des Browsers: je Konto durchgezählt. Ein Wert für alle ginge nicht,
 * weil auth.refresh_tokens je Konto, Anwendung und Browser eindeutig ist.
 */
const GERAET = (wert, kontext) => {
  if (!kontext.geraete.has(wert)) {
    kontext.geraete.set(wert, `${PLATZHALTER}-${kontext.geraete.size + 1}`);
  }
  return kontext.geraete.get(wert);
};

const alle = (regel, namen) => Object.fromEntries(namen.map((name) => [name, regel]));

const PERSON = {
  ...alle(ADRESSE, ['userName', 'email']),
  ...alle(TEXT, ['firstName', 'lastName', 'nickName', 'displayName']),
  preferredLanguage: SPRACHE,
  gender: NULL,
  ...alle(WEG, ['phone', 'country', 'locality', 'postalCode', 'region', 'streetAddress']),
  // Passwort, zweiter Faktor, Passkeys, Codes
  ...alle(WEG, ['secret', 'encodedHash', 'otpSecret', 'code', 'codeHash', 'codes', 'codeChecked']),
  ...alle(WEG, ['challenge', 'allowedCredentialIDs', 'keyId', 'publicKey', 'aaguid']),
  ...alle(WEG, ['attestationType', 'webAuthNTokenName', 'refreshToken']),
  ...alle(WEG, ['url_template', 'urlTemplate']),
  // Gerät
  ...alle(GERAET, ['userAgentID', 'userAgentId']),
  ...alle(WEG, ['userAgent', 'acceptLanguage', 'remoteIP']),
  // Zufällige Kennungen, Fristen und Schalter. `expiry` und `code_returned`
  // müssen bleiben: Daran erkennt ZITADEL beim Neuaufbau, dass es zu einem
  // alten Code keine Mail mehr schicken darf.
  ...alle(BLEIBT, ['id', 'authRequestID', 'sessionID', 'selectedIDPConfigID', 'applicationId']),
  ...alle(BLEIBT, ['tokenId', 'refreshTokenID', 'webAuthNTokenId', 'clientId', 'audience']),
  ...alle(BLEIBT, ['scopes', 'authMethodReferences', 'authMethodsReferences', 'authTime']),
  ...alle(BLEIBT, ['expiry', 'expiration', 'idleExpiration', 'codeReturned', 'code_returned']),
  ...alle(BLEIBT, ['changeRequired', 'notificationType', 'generatorId', 'generatorInfo']),
  ...alle(BLEIBT, ['triggerOrigin', 'applicationName', 'rpID', 'signCount', 'userVerification']),
  // Ablageort des Kontobilds, enthält nur die Kennung; das Bild selbst löscht das Werkzeug.
  ...alle(BLEIBT, ['storeKey', 'reason']),
};

const METADATEN = { key: TEXT, value: BYTES };

const SITZUNG = {
  ...alle(WEG, ['user_agent', 'preferredLanguage', 'challenge', 'allowedCrentialIDs']),
  ...alle(WEG, ['code', 'urlTmpl']),
  metadata: LEER,
  ...alle(BLEIBT, ['userID', 'userResourceOwner', 'checkedAt', 'tokenID', 'lifetime', 'rpid']),
  ...alle(BLEIBT, ['userVerification', 'userVerified', 'expiry', 'codeReturned', 'returnCode']),
  ...alle(BLEIBT, ['generatorId', 'generatorInfo', 'triggerOrigin']),
};

const ABMELDUNG = alle(BLEIBT, [
  'oidc_session_id',
  'user_id',
  'client_id',
  'back_channel_logout_uri',
]);

const ANMELDEANFRAGE = {
  ...alle(WEG, ['login_hint', 'ui_locales']),
  ...alle(BLEIBT, ['login_client', 'client_id', 'redirect_uri', 'state', 'nonce', 'scope']),
  ...alle(BLEIBT, ['audience', 'response_type', 'response_mode', 'code_challenge', 'prompt']),
  ...alle(BLEIBT, ['max_age', 'hint_user_id', 'need_refresh_token', 'issuer']),
  ...alle(BLEIBT, ['organization_id', 'session_id', 'user_id', 'auth_time', 'auth_methods']),
  reason: BLEIBT,
};

const TOKEN = {
  ...alle(WEG, ['userAgent', 'preferredLanguage']),
  ...alle(BLEIBT, ['userID', 'userResourceOwner', 'sessionID', 'clientID', 'audience', 'scope']),
  ...alle(BLEIBT, ['authMethods', 'authTime', 'nonce', 'id', 'lifetime', 'idleLifetime']),
  reason: BLEIBT,
};

// --- Bekannte Ereignisarten ---------------------------------------------------

const arten = (anfang, enden, regeln) => enden.map((ende) => [`${anfang}.${ende}`, regeln]);
const PRUEFUNG = ['check.succeeded', 'check.failed'];
const SCHLUESSEL = ['added', 'verified', 'signcount.changed', 'removed', 'begin.login'];

// Bewusst nicht dabei, weil auf konto.lernpfade.net abgeschaltet oder nie
// benutzt: Anmeldung über fremde Anbieter (user.human.externalidp.*), SAML,
// Gerätecodes, persönliche Zugangstoken, Stellvertretung, Ereignisse aus
// ZITADEL v1.
const REGELN = new Map([
  ...arten('user', ['locked', 'unlocked', 'deactivated', 'reactivated', 'removed'], PERSON),
  ...arten('user', ['username.changed', 'domain.claimed', 'domain.claimed.sent'], PERSON),
  ...arten('user', ['token.added', 'token.removed'], PERSON),
  ...arten('user.metadata', ['set', 'removed', 'removed.all'], METADATEN),
  ...arten('user.human', ['added', 'selfregistered', 'signed.out', 'profile.changed'], PERSON),
  ...arten('user.human', ['address.changed', 'avatar.added', 'avatar.removed'], PERSON),
  ...arten('user.human.initialization', ['code.added', 'code.sent', ...PRUEFUNG], PERSON),
  ...arten('user.human.invite', ['code.added', 'code.sent', ...PRUEFUNG], PERSON),
  ...arten('user.human.email', ['changed', 'verified', 'verification.failed'], PERSON),
  ...arten('user.human.email', ['code.added', 'code.sent'], PERSON),
  ...arten('user.human.phone', ['changed', 'removed', 'verified', 'verification.failed'], PERSON),
  ...arten('user.human.phone', ['code.added', 'code.sent'], PERSON),
  ...arten('user.human.password', ['changed', 'change.sent', 'hash.updated'], PERSON),
  ...arten('user.human.password', ['code.added', 'code.sent', ...PRUEFUNG], PERSON),
  ...arten('user.human.passwordless.initialization.code', ['added', 'requested', 'sent'], PERSON),
  ...arten('user.human.passwordless.initialization.code', PRUEFUNG, PERSON),
  ...arten('user.human.passwordless.token', [...SCHLUESSEL, ...PRUEFUNG], PERSON),
  ...arten('user.human.mfa.u2f.token', [...SCHLUESSEL, ...PRUEFUNG], PERSON),
  ...arten('user.human.mfa.otp', ['added', 'verified', 'removed', 'check.reused'], PERSON),
  ...arten('user.human.mfa.otp', PRUEFUNG, PERSON),
  ...['email', 'sms'].flatMap((weg) =>
    arten(
      `user.human.mfa.otp.${weg}`,
      ['added', 'removed', 'code.added', 'code.sent', ...PRUEFUNG],
      PERSON,
    ),
  ),
  ...arten('user.human.mfa.recoverycode', ['added', 'removed', ...PRUEFUNG], PERSON),
  ...arten('user.human.mfa', ['init.skipped'], PERSON),
  ...arten('user.human.refresh.token', ['added', 'renewed', 'removed'], PERSON),

  ...arten('session', ['added', 'user.checked', 'password.checked', 'intent.checked'], SITZUNG),
  ...arten('session', ['webAuthN.challenged', 'webAuthN.checked', 'totp.checked'], SITZUNG),
  ...arten('session', ['otp.sms.challenged', 'otp.sms.sent', 'otp.sms.checked'], SITZUNG),
  ...arten('session', ['otp.email.challenged', 'otp.email.sent', 'otp.email.checked'], SITZUNG),
  ...arten('session', ['recoveryCode.checked', 'token.set', 'metadata.set'], SITZUNG),
  ...arten('session', ['lifetime.set', 'terminated'], SITZUNG),
  // Stehen im Aggregat der Sitzung (internal/command/logout_session.go).
  ...arten('session_logout.back_channel', ['registered', 'sent'], ABMELDUNG),

  ...arten('auth_request', ['added', 'session.linked', 'code.added'], ANMELDEANFRAGE),
  ...arten('auth_request', ['code.exchanged', 'succeeded', 'failed'], ANMELDEANFRAGE),

  ...arten('oidc_session', ['added', 'access_token.added', 'access_token.revoked'], TOKEN),
  ...arten('oidc_session', ['refresh_token.added', 'refresh_token.renewed'], TOKEN),
  ...arten('oidc_session', ['refresh_token.revoked'], TOKEN),
]);

// --- Anwendung ----------------------------------------------------------------

/** Was für alle Ereignisse eines Kontos gleich bleibt; je Konto einmal anlegen. */
export const neuerKontext = (kennung) => ({ kennung, geraete: new Map() });

/**
 * Hält an, wenn es für die Ereignisart oder die Angabe keine Regel gibt.
 * `angabe` ist `null` bei einem Ereignis ohne Inhalt.
 *
 * @throws {OhneRegel}
 */
export function pruefeBekannt(art, angabe) {
  const regeln = REGELN.get(art);
  if (!regeln) throw new OhneRegel(art);
  // Object.hasOwn: Eine Angabe namens „constructor“ ist unbekannt, nicht geerbt.
  if (angabe !== null && !Object.hasOwn(regeln, angabe)) throw new OhneRegel(art, angabe);
}

/**
 * Was am Inhalt eines Ereignisses zu ändern ist: `weg` nennt Angaben zum
 * Entfernen, `ersatz` neue Werte. `null`, wenn nichts zu tun ist. Ein zweiter
 * Durchgang ändert nichts mehr. Alles andere fasst die Datenbank nicht an,
 * auch keine Zahlen, die JavaScript runden würde.
 *
 * @throws {OhneRegel} bei unbekannter Ereignisart oder Angabe
 */
export function schwaerze(art, inhalt, kontext) {
  pruefeBekannt(art, null);
  const regeln = REGELN.get(art);
  if (inhalt === null || inhalt === undefined) return null;
  if (typeof inhalt !== 'object' || Array.isArray(inhalt))
    throw new OhneRegel(art, '(kein Objekt)');

  const weg = [];
  const ersatz = {};
  for (const [angabe, wert] of Object.entries(inhalt)) {
    pruefeBekannt(art, angabe);
    const regel = regeln[angabe];
    if (regel === BLEIBT) continue;
    if (regel === WEG) {
      weg.push(angabe);
      continue;
    }
    if (wert === '' || wert === null) continue;
    const neu = regel(wert, kontext);
    if (JSON.stringify(neu) !== JSON.stringify(wert)) ersatz[angabe] = neu;
  }
  return weg.length > 0 || Object.keys(ersatz).length > 0 ? { weg, ersatz } : null;
}

const istText = (wert) => typeof wert === 'string' && wert !== '';
const istPlatzhalter = (wert) => wert.startsWith(PLATZHALTER) || wert.endsWith('@konto.invalid');

/** Namen, unter denen sich die Person angemeldet hat (Benutzername, Adresse). */
export const anmeldenamen = (inhalt) =>
  [inhalt?.userName, inhalt?.email].filter((wert) => istText(wert) && !istPlatzhalter(wert));

/**
 * Werte, an denen die Restsuche die Person in jeder Tabelle wiedererkennt:
 * Adressen, Telefonnummer, Passwort-Hashes. Namen, IP-Adressen und
 * Browserkennungen fehlen absichtlich, die teilen sich mehrere Personen.
 */
export const merkmale = (inhalt) =>
  [
    ...[inhalt?.userName, inhalt?.email, inhalt?.login_hint].filter(
      (wert) => istText(wert) && wert.includes('@'),
    ),
    ...[inhalt?.phone, inhalt?.encodedHash, inhalt?.refreshToken].filter(istText),
  ].filter((wert) => wert.length >= 8 && !istPlatzhalter(wert));
