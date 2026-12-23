#!/usr/bin/env node
// Beweist die Schwärzung (konto/schwaerzung/) gegen einen echten ZITADEL: ein
// Konto anlegen, benutzen, löschen, schwärzen. Danach steht keiner seiner Werte
// mehr in der Datenbank, andere Konten melden sich an wie vorher, der Hub kann
// die Löschung weiter belegen, und ZITADEL baut seine Tabellen aus den
// geschwärzten Ereignissen fehlerfrei neu auf.
//
// Dazu die Fristen bestehender Konten: Ersetzte Passwort-Hashes, Geräte
// beendeter Sitzungen und nie beendete Anmeldungen verschwinden, das gültige
// Passwort, laufende Sitzungen und Token gelten weiter, auch nach dem Neuaufbau.
//
// NUR gegen die Testumgebung (konto/pruefung/e2e): Das Skript schreibt in deren
// Datenbank, leert Tabellen und startet ZITADEL neu. Die Einrichtung davor steht
// in .github/workflows/konto-e2e.yml, Job „schwaerzung“. Alle Personen sind erfunden.
//
//   node konto/pruefung/schwaerzung-pruefung.mjs --basis http://localhost:8080 \
//     --schluessel <pem> --geheim <Ordner aus einrichten.mjs> --bild <Image des Werkzeugs>
import { spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes, scryptSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { apiMit, systemToken } from '../einrichtung/zugang.mjs';
import { zitadelHash } from '../uebernahme/umwandeln.mjs';
import { totp } from './totp.mjs';

const { values: arg } = parseArgs({
  options: {
    basis: { type: 'string' },
    schluessel: { type: 'string' },
    geheim: { type: 'string' },
    bild: { type: 'string' },
  },
});
for (const pflicht of ['basis', 'schluessel', 'geheim', 'bild']) {
  if (!arg[pflicht]) throw new Error(`--${pflicht} fehlt`);
}
const BASIS = arg.basis.replace(/\/$/, '');
if (!['localhost', '127.0.0.1'].includes(new URL(BASIS).hostname)) {
  throw new Error('schwaerzung-pruefung.mjs läuft nur gegen eine Testinstanz auf localhost.');
}

let fehler = 0;
function pruefe(bedingung, text) {
  console.log(`${bedingung ? 'OK    ' : 'FEHLER'} ${text}`);
  if (!bedingung) fehler += 1;
}
const abschnitt = (text) => console.log(`\n== ${text}`);

/** Wartet, bis `frage` etwas Wahres liefert. Fehler zählen als „noch nicht“. */
async function warteBis(text, sekunden, frage) {
  const ende = Date.now() + sekunden * 1000;
  let letzter = '';
  while (Date.now() < ende) {
    try {
      const antwort = await frage();
      if (antwort) return antwort;
    } catch (grund) {
      letzter = ` (zuletzt: ${grund.message})`;
    }
    await new Promise((weiter) => setTimeout(weiter, 2000));
  }
  throw new Error(`Nach ${sekunden} s nicht erreicht: ${text}${letzter}`);
}

// --- Docker, Datenbank, Werkzeug -------------------------------------------------

/** Nicht spawnSync: Der Empfänger unten muss währenddessen antworten können. */
function lauf(befehl, argumente, eingabe = '') {
  return new Promise((fertig, kaputt) => {
    const kind = spawn(befehl, argumente);
    const aus = [];
    const err = [];
    kind.stdout.on('data', (stueck) => aus.push(stueck));
    kind.stderr.on('data', (stueck) => err.push(stueck));
    kind.on('error', kaputt);
    kind.on('close', (code) =>
      fertig({ code, aus: Buffer.concat(aus).toString(), err: Buffer.concat(err).toString() }),
    );
    kind.stdin.end(eingabe);
  });
}

async function compose(...argumente) {
  const datei = path.join(import.meta.dirname, 'e2e/compose.yaml');
  const eingabe = typeof argumente.at(-1) === 'object' ? argumente.pop().eingabe : '';
  const r = await lauf('docker', ['compose', '-f', datei, ...argumente], eingabe);
  if (r.code !== 0) throw new Error(`docker compose ${argumente[0]}: ${r.err.slice(-600)}`);
  return r.aus;
}
const inDerDatenbank = ['exec', '-T', 'konto-db'];

/** Führt SQL aus; Zeilen kommen als Objekte zurück. */
async function sql(abfrage) {
  const aus = await compose(
    ...inDerDatenbank,
    ...['psql', '-U', 'zitadel', '-d', 'zitadel', '-qAt', '-v', 'ON_ERROR_STOP=1', '-f', '-'],
    { eingabe: `SELECT coalesce(json_agg(z), '[]') FROM (${abfrage}) z;` },
  );
  return JSON.parse(aus);
}
const aendere = (befehle) =>
  compose(
    ...inDerDatenbank,
    ...['psql', '-U', 'zitadel', '-d', 'zitadel', '-qAt', '-v', 'ON_ERROR_STOP=1', '-f', '-'],
    { eingabe: befehle },
  );
const text = (wert) => `'${String(wert).replaceAll("'", "''")}'`;
const liste = (werte) => `ARRAY[${werte.map(text).join(',')}]::text[]`;

/** Das Werkzeug so, wie es auf Railway läuft: als Image, Angaben über die Umgebung. */
async function werkzeug(umgebung = {}) {
  const angaben = {
    SCHWAERZUNG_DB: 'postgresql://zitadel:zitadel@konto-db:5432/zitadel',
    ...umgebung,
  };
  const r = await lauf('docker', [
    ...['run', '--rm', '--network', 'konto-e2e_default'],
    ...Object.entries(angaben).flatMap(([name, wert]) => ['-e', `${name}=${wert}`]),
    arg.bild,
  ]);
  console.log(r.aus.trim() || r.err.trim());
  let bericht = {};
  try {
    bericht = JSON.parse(r.aus);
  } catch {
    // Dann scheitert die Prüfung, die den Bericht liest.
  }
  return { code: r.code, bericht, alles: r.aus + r.err };
}

// --- Empfänger für Mails und Konto-Ereignisse --------------------------------------

// ZITADEL soll seine Aufträge wirklich abarbeiten: Mails mit Codes und die
// Meldungen an die Apps. Die Meldungen hinterlassen Werte in queue.river_job.
const empfangen = { '/mail': 0, '/auth/konto-ereignis': 0, '/auth/abmelden-rueckkanal': 0 };
const empfaenger = createServer((anfrage, antwort) => {
  anfrage.resume();
  anfrage.on('end', () => {
    if (anfrage.url in empfangen) empfangen[anfrage.url] += 1;
    antwort.writeHead(200, { 'content-type': 'application/json' }).end('{}');
  });
});
await new Promise((bereit) => empfaenger.listen(3290, bereit));

// --- Aufrufe an ZITADEL ---------------------------------------------------------------

const geheim = (datei) => JSON.parse(readFileSync(path.join(arg.geheim, datei), 'utf8'));
/** Je Aufruf neu signiert: Das Token gilt nur zehn Minuten. */
const admin = (...angaben) =>
  apiMit(
    BASIS,
    systemToken({ nutzer: 'einrichtung', aussteller: BASIS, schluesselPfad: arg.schluessel }),
  )(...angaben);
/** Wie die Anmelde-App (konto/login): Sitzungen anlegen und verknüpfen. */
const anmeldeApp = apiMit(BASIS, geheim('konto-login.json').ZITADEL_SERVICE_USER_TOKEN);

async function muss(was, versprechen) {
  const r = await versprechen;
  if (!r.ok) throw new Error(`${was}: ${r.status} ${String(r.daten?.message ?? '').slice(0, 200)}`);
  return r.daten;
}

const orgId = (await muss('Organisation lesen', admin('GET', '/admin/v1/orgs/default'))).org.id;

const anlegen = (person) =>
  muss(
    'Konto anlegen',
    admin('POST', '/v2/users/human', {
      organization: { orgId },
      username: person.adresse,
      profile: {
        givenName: person.vorname,
        familyName: person.nachname,
        nickName: person.spitzname,
        displayName: `${person.vorname} ${person.nachname}`,
        preferredLanguage: 'de',
        gender: 'GENDER_DIVERSE',
      },
      email: person.mitCode
        ? { email: person.adresse, sendCode: {} }
        : { email: person.adresse, isVerified: true },
      ...(person.telefon ? { phone: { phone: person.telefon, isVerified: true } } : {}),
      ...(person.hash
        ? { hashedPassword: { hash: person.hash, changeRequired: false } }
        : { password: { password: person.passwort, changeRequired: false } }),
    }),
  ).then((daten) => daten.userId);

const geraet = (person) => ({
  fingerprintId: person.fingerabdruck,
  ip: person.ip,
  description: person.browser,
  header: { 'user-agent': { values: [person.browser] } },
});

const sitzung = (person, passwort = person.passwort, mehr = {}) =>
  anmeldeApp('POST', '/v2/sessions', {
    checks: { user: { loginName: person.adresse }, password: { password: passwort } },
    userAgent: geraet(person),
    lifetime: '3600s',
    ...mehr,
  });

/** Anmeldung an einer App beginnen. Liefert die Kennung der Anmeldeanfrage. */
async function anfrage(app, hinweis) {
  const adresse = new URL('/oauth/v2/authorize', BASIS);
  adresse.search = new URLSearchParams({
    client_id: app.id,
    redirect_uri: app.rueckkehr,
    response_type: 'code',
    scope: app.scope,
    state: randomBytes(12).toString('hex'),
    nonce: randomBytes(12).toString('hex'),
    login_hint: hinweis,
    ui_locales: 'de',
  });
  const antwort = await fetch(adresse, { redirect: 'manual' });
  const ziel = new URL(antwort.headers.get('location') ?? '/', BASIS);
  const kennung = ziel.searchParams.get('authRequest');
  if (!kennung) throw new Error(`Keine Anmeldeanfrage (${antwort.status})`);
  return kennung;
}

async function token(app, angaben) {
  const antwort = await fetch(`${BASIS}/oauth/v2/token`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${Buffer.from(`${encodeURIComponent(app.id)}:${encodeURIComponent(app.secret)}`).toString('base64')}`,
    },
    body: new URLSearchParams(angaben),
  });
  if (!antwort.ok)
    throw new Error(`Token: ${antwort.status} ${(await antwort.text()).slice(0, 200)}`);
  return antwort.json();
}

/** Ganze Anmeldung an einer App: Anfrage, Sitzung, Rückkehr mit Code, Token. */
async function anmelden(person, app) {
  const kennung = await anfrage(app, person.adresse);
  const { sessionId, sessionToken } = await muss('Sitzung', sitzung(person));
  const { callbackUrl } = await muss(
    'Rückkehr',
    anmeldeApp('POST', `/v2/oidc/auth_requests/${kennung}`, {
      session: { sessionId, sessionToken },
    }),
  );
  const tokens = await token(app, {
    grant_type: 'authorization_code',
    code: new URL(callbackUrl).searchParams.get('code'),
    redirect_uri: app.rueckkehr,
  });
  return { sessionId, sessionToken, tokens };
}

const anwendung = (schluessel, basis, scope) => {
  const { AUTH_CLIENT_ID: id, AUTH_CLIENT_SECRET: secret } = geheim(`${schluessel}-auth.json`);
  return { id, secret, scope, rueckkehr: `${basis}/auth/rueckkehr` };
};
const HUB = anwendung('hub', 'http://127.0.0.1:3210', 'openid profile email offline_access');
const AIPFAD = anwendung('aipfad', 'http://127.0.0.1:3101', 'openid profile email');

// --- Ein Passkey aus Software ------------------------------------------------------------

/** CBOR (RFC 8949), nur was eine Passkey-Registrierung braucht. */
function cbor(wert) {
  const kopf = (art, laenge) => {
    if (laenge < 24) return Buffer.from([(art << 5) | laenge]);
    if (laenge < 256) return Buffer.from([(art << 5) | 24, laenge]);
    return Buffer.from([(art << 5) | 25, laenge >> 8, laenge & 255]);
  };
  if (typeof wert === 'number') return wert >= 0 ? kopf(0, wert) : kopf(1, -1 - wert);
  if (Buffer.isBuffer(wert)) return Buffer.concat([kopf(2, wert.length), wert]);
  if (typeof wert === 'string')
    return Buffer.concat([kopf(3, Buffer.byteLength(wert)), Buffer.from(wert)]);
  const paare = [...wert].flatMap(([name, inhalt]) => [cbor(name), cbor(inhalt)]);
  return Buffer.concat([kopf(5, wert.size), ...paare]);
}

/** Antwort eines Passkeys auf eine Registrierung (WebAuthn, ES256, ohne Beglaubigung). */
function passkey(optionen) {
  const { x, y } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({
    format: 'jwk',
  });
  const kennung = randomBytes(32);
  const schluessel = cbor(
    new Map([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(x, 'base64url')],
      [-3, Buffer.from(y, 'base64url')],
    ]),
  );
  const daten = Buffer.concat([
    createHash('sha256').update('localhost').digest(),
    Buffer.from([0x45]), // anwesend, geprüft, mit Schlüssel
    Buffer.alloc(4), // Zähler
    Buffer.alloc(16), // Modell: keine Angabe
    Buffer.from([0, kennung.length]),
    kennung,
    schluessel,
  ]);
  const id = kennung.toString('base64url');
  return {
    id,
    rawId: id,
    type: 'public-key',
    response: {
      clientDataJSON: Buffer.from(
        JSON.stringify({
          type: 'webauthn.create',
          challenge: optionen.publicKey.challenge,
          origin: BASIS,
          crossOrigin: false,
        }),
      ).toString('base64url'),
      attestationObject: cbor(
        new Map([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          ['authData', daten],
        ]),
      ).toString('base64url'),
    },
  };
}

// --- Auskunft des Hubs ----------------------------------------------------------------------

// Der echte Code des Hubs, mit demselben Dienstkonto und derselben Rolle wie
// im Betrieb. `server-only` ist nur eine Marke für Next.js und hier nicht installiert.
registerHooks({
  resolve: (name, kontext, weiter) =>
    name === 'server-only'
      ? { url: 'data:text/javascript,', shortCircuit: true }
      : weiter(name, kontext),
});
const { kontoAuskunft } = await import('../../lernpfade/src/server/konto/konto-auskunft.ts');
const plattform = geheim('plattform-auth.json');
const hubFragt = kontoAuskunft({
  aussteller: BASIS,
  fetchImpl: fetch,
  token: () =>
    token(
      { id: plattform.PLATTFORM_CLIENT_ID, secret: plattform.PLATTFORM_CLIENT_SECRET },
      {
        grant_type: 'client_credentials',
        scope: 'openid urn:zitadel:iam:org:project:id:zitadel:aud',
      },
    ).then((t) => t.access_token),
});

// --- 1. Vier Personen -------------------------------------------------------------------------

const zufall = randomBytes(4).toString('hex');
const neuesPasswort = () => `Pruefung-${randomBytes(18).toString('base64url')}`;
const person = (name, angaben) => ({
  adresse: `${name}-${zufall}@konto.test`,
  passwort: neuesPasswort(),
  ip: '198.51.100.20',
  browser: 'Vergleichsbrowser/1.0',
  fingerabdruck: `fingerabdruck-${name}-${zufall}`,
  ...angaben,
});
const ada = person('quirinalda', {
  vorname: 'Quirinalda',
  nachname: 'Zwirnhuber',
  spitzname: 'Quirlchen',
  telefon: '+4915228817386', // laut Bundesnetzagentur nie vergeben
  ip: '203.0.113.77',
  browser: 'Pruefbrowser-Q/7.7',
  mitCode: true,
});
// Die Adresse verrät den Namen nicht: Sie geht später an ein anderes Konto über.
const ADA_NEU = {
  adresse: `postfach-${zufall}@konto.test`,
  vorname: 'Walpurgine',
  nachname: 'Knottenberg',
};
const NOTIZ = `Lieblingsfarbe Petrol ${zufall}`;
const SCHLUESSELNAME = `Schluesselbund-${zufall}`;
const bert = person('bertram', { vorname: 'Bertram', nachname: 'Bleibtreu', spitzname: 'Bert' });
const cara = person('carlotta', { vorname: 'Carlotta', nachname: 'Wartezeit', spitzname: 'Caro' });
// Ihre Adresse enthält die von Ada, wie johanna@… die von anna@…
const emma = person('emma-quirinalda', {
  vorname: 'Emma',
  nachname: 'Langmut',
  spitzname: 'Emmi',
  fingerabdruck: `fingerabdruck-emma-${zufall}`,
});

abschnitt('Konten anlegen und benutzen');
bert.id = await anlegen(bert);
cara.id = await anlegen(cara);
emma.id = await anlegen(emma);
ada.id = await anlegen(ada);
const konto = `/v2/users/${ada.id}`;
await warteBis('Anmeldung nach dem Anlegen', 60, async () => (await sitzung(bert)).ok);
await anmelden(bert, HUB);
await muss('Sitzung', sitzung(cara));

// Adresse bestätigen, ein falsches Passwort, zwei Anmeldungen an Apps, eine mit Abmeldung.
const { verificationCode } = await muss(
  'Code zur Adresse',
  admin('POST', `${konto}/email/resend`, { returnCode: {} }),
);
await muss('Adresse bestätigen', admin('POST', `${konto}/email/verify`, { verificationCode }));
pruefe(!(await sitzung(ada, 'falsches-Passwort-123')).ok, 'Falsches Passwort wird abgelehnt');
const imHub = await anmelden(ada, HUB);
await token(HUB, { grant_type: 'refresh_token', refresh_token: imHub.tokens.refresh_token });
const inAipfad = await anmelden(ada, AIPFAD);
await muss('Abmelden', anmeldeApp('DELETE', `/v2/sessions/${inAipfad.sessionId}`, {}));
await anfrage(HUB, ada.adresse); // begonnen und nie beendet

// Namen, Adresse und Passwort ändern.
const adaAlt = { ...ada };
await muss(
  'Profil und Benutzername ändern',
  admin('PUT', `/v2/users/human/${ada.id}`, {
    username: ADA_NEU.adresse,
    profile: {
      givenName: ADA_NEU.vorname,
      familyName: ADA_NEU.nachname,
      nickName: 'Walli',
      displayName: `${ADA_NEU.vorname} ${ADA_NEU.nachname}`,
      preferredLanguage: 'en',
    },
  }),
);
const adresswechsel = await muss(
  'Adresse ändern',
  admin('POST', `${konto}/email`, { email: ADA_NEU.adresse, returnCode: {} }),
);
await muss(
  'Neue Adresse bestätigen',
  admin('POST', `${konto}/email/verify`, { verificationCode: adresswechsel.verificationCode }),
);
Object.assign(ada, ADA_NEU, { passwort: neuesPasswort() });
await muss('Mail zum Zurücksetzen', admin('POST', `${konto}/password_reset`, { sendLink: {} }));
const ruecksetzen = await muss(
  'Code zum Zurücksetzen',
  admin('POST', `${konto}/password_reset`, { returnCode: {} }),
);
await muss(
  'Passwort ändern',
  admin('POST', `${konto}/password`, {
    newPassword: { password: ada.passwort, changeRequired: false },
    verificationCode: ruecksetzen.verificationCode,
  }),
);
await warteBis('Anmeldung mit neuem Namen und Passwort', 60, async () => (await sitzung(ada)).ok);
pruefe(!(await sitzung(ada, adaAlt.passwort)).ok, 'Das alte Passwort gilt nicht mehr');

// Zweiter Faktor, Passkey, Metadaten, Sperre.
const app = await muss('Authenticator-App', admin('POST', `${konto}/totp`, {}));
await muss('Code der App', admin('POST', `${konto}/totp/verify`, { code: totp(app.secret) }));
const { code } = await muss(
  'Code für den Passkey',
  admin('POST', `${konto}/passkeys/registration_link`, { returnCode: {} }),
);
const neu = await muss(
  'Passkey beginnen',
  admin('POST', `${konto}/passkeys`, { code, domain: 'localhost' }),
);
await muss(
  'Passkey bestätigen',
  admin('POST', `${konto}/passkeys/${neu.passkeyId}`, {
    publicKeyCredential: passkey(neu.publicKeyCredentialCreationOptions),
    passkeyName: SCHLUESSELNAME,
  }),
);
await muss(
  'Metadaten',
  admin('POST', `${konto}/metadata`, {
    metadata: [{ key: 'notiz', value: Buffer.from(NOTIZ).toString('base64') }],
  }),
);
await muss(
  'Sitzung mit Passkey-Anfrage',
  sitzung(ada, ada.passwort, {
    metadata: { notiz: Buffer.from(NOTIZ).toString('base64') },
    challenges: {
      webAuthN: {
        domain: 'localhost',
        userVerificationRequirement: 'USER_VERIFICATION_REQUIREMENT_REQUIRED',
      },
    },
  }),
);
await anfrage(HUB, ada.adresse);
await muss('Sperren', admin('POST', `${konto}/lock`, {}));
await muss('Entsperren', admin('POST', `${konto}/unlock`, {}));

abschnitt('Löschen');
await muss('Konto löschen', admin('DELETE', konto));
await muss('Konto löschen', admin('DELETE', `/v2/users/${cara.id}`));
await warteBis('Konten sind weg', 60, async () => {
  const befunde = [await hubFragt(ada.id), await hubFragt(cara.id)];
  return befunde.every((befund) => befund.art === 'geloescht');
});
// Offene Aufträge hielten das Werkzeug an. Gezählt werden nur die der beiden
// Personen; die Meldung über die Löschung kommt als letzte dazu.
await warteBis('Alle Aufträge der gelöschten Konten erledigt', 420, async () => {
  const auftraege = await sql(
    `SELECT args->>'eventType' AS art, state IN ('completed', 'cancelled', 'discarded') AS erledigt
       FROM queue.river_job
      WHERE position(${text(ada.id)} IN args::text) > 0 OR position(${text(cara.id)} IN args::text) > 0`,
  );
  return (
    auftraege.filter((auftrag) => auftrag.art === 'user.removed').length >= 2 &&
    auftraege.every((auftrag) => auftrag.erledigt)
  );
});
for (const [pfad, anzahl] of Object.entries(empfangen)) {
  pruefe(anzahl > 0, `ZITADEL hat zugestellt: ${pfad} (${anzahl})`);
}

// --- 2. Bedenkzeit -------------------------------------------------------------------------------

abschnitt('Innerhalb der 14 Tage geschieht nichts');
const ID = text(ada.id);
/** Alles, was zu Ada gehört, unabhängig vom Werkzeug bestimmt. */
const ADAS = `(SELECT aggregate_id FROM eventstore.events2
  WHERE aggregate_type IN ('user', 'session', 'oidc_session', 'auth_request')
    AND (aggregate_id = ${ID} OR position(${ID} IN payload::text) > 0
      OR lower(payload->>'login_hint') = ANY(${liste([adaAlt.adresse, ada.adresse])})))`;
const adas = (await sql(`SELECT DISTINCT aggregate_id AS id FROM ${ADAS} a`)).map(
  (zeile) => zeile.id,
);
const GEHOERT_ADA = `aggregate_id = ANY(${liste(adas)})`;
const [{ stand }] = await sql('SELECT max(position)::text AS stand FROM eventstore.events2');
const abdruck = async () => {
  const [zeile] = await sql(`
    SELECT count(*)::int AS zeilen,
           md5(string_agg(concat_ws('|', instance_id, aggregate_type, aggregate_id, event_type, sequence,
             revision, created_at, creator, owner, position, in_tx_order), '#' ORDER BY position, in_tx_order,
             aggregate_id)) AS geruest,
           md5(string_agg(payload::text, '#' ORDER BY position, in_tx_order, aggregate_id)
             FILTER (WHERE NOT ${GEHOERT_ADA})) AS fremde,
           md5(string_agg(coalesce(payload::text, '-'), '#' ORDER BY position, in_tx_order, aggregate_id)
             FILTER (WHERE ${GEHOERT_ADA})) AS adas
      FROM eventstore.events2 WHERE position <= ${stand}`);
  return zeile;
};

const zuFrueh = await werkzeug();
pruefe(zuFrueh.code === 0, 'Probe läuft durch');
pruefe(
  zuFrueh.bericht.personen?.inBedenkzeit === 2 && zuFrueh.bericht.personen?.offen === 0,
  'Zwei gelöschte Konten, beide in der Bedenkzeit, keines offen',
);
const vorFrist = await abdruck();
const ernstZuFrueh = await werkzeug({ SCHWAERZUNG_MODUS: 'schwaerzen', SCHWAERZUNG_ERWARTET: '1' });
pruefe(ernstZuFrueh.code === 1, 'Schwärzen vor der Frist bricht ab');
pruefe((await abdruck()).adas === vorFrist.adas, 'Nichts geändert');

// --- 3. Schwärzen ------------------------------------------------------------------------------------

abschnitt('Fünfzehn Tage später: Probe');
await aendere(
  `UPDATE eventstore.events2 SET created_at = created_at - interval '15 days' WHERE ${GEHOERT_ADA};`,
);
// Jemand registriert sich inzwischen mit Adas letzter Adresse.
const dora = person('dora', {
  adresse: ada.adresse,
  vorname: 'Dorothea',
  nachname: 'Nachfolgerin',
  spitzname: 'Dora',
});
dora.id = await anlegen(dora);
await warteBis('Anmeldung des neuen Kontos', 60, async () => (await sitzung(dora)).ok);

const arten = (
  await sql(
    `SELECT DISTINCT event_type AS art FROM eventstore.events2 WHERE ${GEHOERT_ADA} ORDER BY 1`,
  )
).map((zeile) => zeile.art);
console.log(`Ereignisarten zu Ada: ${arten.join(', ')}`);
for (const art of [
  'user.human.added',
  'user.human.profile.changed',
  'user.human.email.changed',
  'user.username.changed',
  'user.human.password.changed',
  'user.human.mfa.otp.added',
  'user.human.passwordless.token.verified',
  'user.metadata.set',
  'session.added',
  'session.webAuthN.challenged',
  'auth_request.added',
  'oidc_session.added',
]) {
  pruefe(arten.includes(art), `Die Probe enthält ${art}`);
}

const hashes = (
  await sql(
    `SELECT payload->>'encodedHash' AS hash FROM eventstore.events2
      WHERE aggregate_id = ${ID} AND payload ? 'encodedHash'`,
  )
).map((zeile) => zeile.hash);
pruefe(hashes.length >= 2, `Passwort-Hashes in den Ereignissen (${hashes.length})`);

const GEHEIMES = {
  'alte Adresse': adaAlt.adresse,
  'alter Vorname': adaAlt.vorname,
  'alter Nachname': adaAlt.nachname,
  Spitzname: adaAlt.spitzname,
  'neuer Vorname': ada.vorname,
  'neuer Nachname': ada.nachname,
  Telefonnummer: ada.telefon,
  'IP-Adresse': ada.ip,
  Browser: ada.browser,
  Browserkennung: ada.fingerabdruck,
  'Name des Passkeys': SCHLUESSELNAME,
  Metadaten: NOTIZ,
  ...Object.fromEntries(hashes.map((hash, i) => [`Passwort-Hash ${i + 1}`, hash])),
};
/** Schreibweisen, in denen ein Wert in der Datenbank stehen kann: Text, Base64, Bytes. */
const schreibweisen = (wert) => {
  const bytes = Buffer.from(wert);
  return [wert, bytes.toString('base64').replace(/=+$/, ''), bytes.toString('hex')];
};

/**
 * Alles, was die Datenbank preisgibt: Abzug, Statistik, Inhalt der Aufträge.
 * Ohne Emmas Adresse: Darin steht die von Ada zu Recht.
 */
async function alles() {
  const abzug = await compose(...inDerDatenbank, 'pg_dump', '-U', 'zitadel', 'zitadel');
  const statistik = await sql(
    `SELECT concat_ws(' ', most_common_vals::text, histogram_bounds::text, most_common_elems::text) AS werte FROM pg_stats`,
  );
  const auftraege = await sql(
    `SELECT convert_from(decode(args->>'eventData', 'base64'), 'UTF8') AS inhalt
       FROM queue.river_job WHERE args->>'eventData' IS NOT NULL`,
  );
  return [abzug, ...statistik.map((z) => z.werte), ...auftraege.map((z) => z.inhalt)]
    .join('\n')
    .toLowerCase()
    .replaceAll(emma.adresse, ' ');
}
const stehtDrin = (heuhaufen, wert) =>
  schreibweisen(wert).some((weise) => heuhaufen.includes(weise.toLowerCase()));

await aendere('ANALYZE;'); // damit auch die Statistik Werte enthält
const vorher = await alles();
for (const [was, wert] of Object.entries(GEHEIMES)) {
  pruefe(stehtDrin(vorher, wert), `Vorher zu finden: ${was}`);
}

const vorProbe = await abdruck();
const probe = await werkzeug();
pruefe(
  probe.code === 0 && Object.keys(probe.bericht.hindernisse ?? { x: 1 }).length === 0,
  'Probe ohne Hindernisse',
);
pruefe(probe.bericht.personen?.offen === 1, 'Eine Person offen');
pruefe(probe.bericht.personen?.inBedenkzeit === 1, 'Das zweite Konto wartet noch');
pruefe(JSON.stringify(await abdruck()) === JSON.stringify(vorProbe), 'Die Probe ändert nichts');
pruefe(
  (await werkzeug({ SCHWAERZUNG_MODUS: 'schwaerzen', SCHWAERZUNG_ERWARTET: '2' })).code === 1 &&
    JSON.stringify(await abdruck()) === JSON.stringify(vorProbe),
  'Eine falsche erwartete Zahl ändert nichts',
);

abschnitt('Schwärzen, während ZITADEL läuft');
const ernst = await werkzeug({
  SCHWAERZUNG_MODUS: 'schwaerzen',
  SCHWAERZUNG_ERWARTET: String(probe.bericht.personen?.offen),
});
pruefe(ernst.code === 0, 'Schwärzung läuft durch');

/** Alles, was nach der Schwärzung gelten muss; läuft nach dem Neuaufbau ein zweites Mal. */
async function nachSchwaerzung() {
  const jetzt = await alles();
  for (const [was, wert] of Object.entries(GEHEIMES)) {
    pruefe(!stehtDrin(jetzt, wert), `Nicht mehr zu finden: ${was}`);
  }
  const [{ anzahl }] = await sql(
    `SELECT count(*)::int AS anzahl FROM eventstore.events2
      WHERE position(${text(ada.adresse)} IN lower(payload::text)) > 0 AND aggregate_id <> ${text(dora.id)}`,
  );
  pruefe(anzahl === 0, 'Die neue Adresse steht nur noch beim neuen Konto');

  const heute = await abdruck();
  pruefe(heute.zeilen === vorProbe.zeilen, `Gleich viele Ereignisse (${heute.zeilen})`);
  pruefe(
    heute.geruest === vorProbe.geruest,
    'Arten, Reihenfolge, Zeitpunkte und Urheber unverändert',
  );
  pruefe(heute.fremde === vorProbe.fremde, 'Alle Ereignisse anderer Konten unverändert');

  const gesucht = await hubFragt(ada.id);
  pruefe(gesucht.art === 'geloescht', 'Der Hub kann die Löschung weiter belegen');
  const tage = (Date.now() - (gesucht.um?.getTime() ?? Date.now())) / 86_400_000;
  pruefe(tage > 14.9 && tage < 15.1, 'mit dem Zeitpunkt der Löschung');
  pruefe(
    (await hubFragt(bert.id)).art === 'vorhanden',
    'Das andere Konto gibt es für den Hub weiter',
  );

  pruefe((await sitzung(bert)).ok, 'Das andere Konto meldet sich an');
  pruefe(Boolean((await anmelden(bert, HUB)).tokens.id_token), 'auch an einer App');
  pruefe((await sitzung(dora)).ok, 'Das neue Konto mit der alten Adresse meldet sich an');
  pruefe((await sitzung(emma)).ok, 'Das Konto, dessen Adresse die alte enthält, meldet sich an');
  pruefe(!(await sitzung(adaAlt)).ok, 'Das gelöschte Konto meldet sich nicht an');

  const nochmal = await werkzeug();
  const { offen, bereitsGeschwaerzt, inBedenkzeit } = nochmal.bericht.personen ?? {};
  pruefe(
    nochmal.code === 0 && offen === 0 && bereitsGeschwaerzt === 1,
    'Zweiter Lauf: nichts mehr offen',
  );
  pruefe(
    inBedenkzeit === 1 && stehtDrin(jetzt, cara.adresse),
    'Das Konto in der Bedenkzeit ist unberührt',
  );
}
await nachSchwaerzung();

const ausgaben = [zuFrueh, ernstZuFrueh, probe, ernst].map((l) => l.alles).join('\n');
const verraten = [...Object.values(GEHEIMES), ada.adresse, ada.id, cara.adresse, cara.id];
pruefe(
  verraten.every((wert) => !stehtDrin(ausgaben.toLowerCase(), wert)),
  'Die Ausgabe des Werkzeugs nennt keinen Wert und keine Kennung',
);

// --- 4. Fristen bestehender Konten --------------------------------------------------------------------

abschnitt('Zwei bestehende Konten mit Vergangenheit');
const ALTES_GERAET = { ip: '192.0.2.61', browser: 'Altbrowser-F/1.1' };
const JETZIGES_GERAET = {
  ip: '192.0.2.62',
  browser: 'Neubrowser-F/2.2',
  fingerabdruck: `fingerabdruck-neu-${zufall}`,
};
// Friedas Konto kommt aus einer App, wie die ersten im Betrieb: Den scrypt-Hash
// ersetzt ZITADEL bei der ersten Anmeldung selbst (hash.updated).
const friedasPasswort = neuesPasswort();
const salz = randomBytes(16);
const appHash = scryptSync(friedasPasswort, salz, 64, { N: 65536, r: 8, p: 1, maxmem: 2 ** 27 });
const frieda = person('friederike', {
  ...ALTES_GERAET,
  vorname: 'Friederike',
  nachname: 'Immerda',
  spitzname: 'Frieda',
  passwort: friedasPasswort,
  hash: zitadelHash(`scrypt$65536$8$1$${salz.toString('base64')}$${appHash.toString('base64')}`),
});
frieda.id = await anlegen(frieda);
const friedaHeute = { ...frieda, ...JETZIGES_GERAET };
await warteBis(
  'Anmeldung mit übernommenem Passwort',
  60,
  async () => (await sitzung(friedaHeute)).ok,
);
// Gerda wechselt ihr Passwort dreimal.
const gerda = person('gerda', { vorname: 'Gerda', nachname: 'Wechsel', spitzname: 'Gerdi' });
const gerdasPasswoerter = [gerda.passwort];
gerda.id = await anlegen(gerda);
await warteBis('Anmeldung von Gerda', 60, async () => (await sitzung(gerda)).ok);
while (gerdasPasswoerter.length < 4) {
  const passwort = neuesPasswort();
  await muss(
    'Passwort wechseln',
    admin('POST', `/v2/users/${gerda.id}/password`, {
      newPassword: { password: passwort, changeRequired: false },
      currentPassword: gerda.passwort,
    }),
  );
  gerda.passwort = passwort;
  gerdasPasswoerter.push(passwort);
}
const hashesVon = async (konto) =>
  (
    await sql(
      `SELECT sequence::int AS folge, event_type AS art, payload->>'encodedHash' AS hash FROM eventstore.events2
        WHERE aggregate_type = 'user' AND aggregate_id = ${text(konto.id)} AND payload ? 'encodedHash'
        ORDER BY sequence`,
    )
  ).map((zeile) => ({ ...zeile, id: konto.id }));
const friedas = await hashesVon(frieda);
const gerdas = await hashesVon(gerda);
pruefe(
  friedas.map((e) => e.art).join() === 'user.human.added,user.human.password.hash.updated',
  'Friedas gültiger Hash stammt aus hash.updated',
);
pruefe(gerdas.length === 4, `Gerda hat vier Passwort-Hashes (${gerdas.length})`);

// Vom alten Gerät: eine Anmeldung am Hub mit Abmeldung, eine abgelaufene
// Sitzung, eine ohne Person. Vom jetzigen: eine vor kurzem beendete Sitzung und
// eine laufende. Dazu zwei nie beendete Anfragen mit fremden Adressen.
const damals = await anmelden(frieda, HUB);
await muss('Abmelden', anmeldeApp('DELETE', `/v2/sessions/${damals.sessionId}`, {}));
const abgelaufen = await muss('Sitzung', sitzung(frieda));
const ohnePerson = await muss(
  'Sitzung ohne Person',
  anmeldeApp('POST', '/v2/sessions', { userAgent: geraet(frieda), lifetime: '3600s' }),
);
const neulich = await muss('Sitzung', sitzung(friedaHeute));
await muss('Abmelden', anmeldeApp('DELETE', `/v2/sessions/${neulich.sessionId}`, {}));
const laufend = await anmelden(friedaHeute, HUB);
const VERTIPPT = `vertippt-${zufall}@fremd.test`;
const EBEN_ERST = `eben-erst-${zufall}@fremd.test`;
await anfrage(HUB, VERTIPPT);
await anfrage(HUB, EBEN_ERST);

/** Rückt Ereignisse in die Vergangenheit. */
const vorTagen = (tage, wo) =>
  aendere(
    `UPDATE eventstore.events2 SET created_at = created_at - interval '${tage} days' WHERE ${wo};`,
  );
const ereignis = ({ id, folge }) =>
  `aggregate_type = 'user' AND aggregate_id = ${text(id)} AND sequence = ${folge}`;
const ablauf = (art, id) => `aggregate_type = '${art}' AND aggregate_id = ${text(id)}`;
const tokenAblauf = (sitzungsId) =>
  `aggregate_type = 'oidc_session' AND aggregate_id IN (SELECT aggregate_id FROM eventstore.events2
     WHERE event_type = 'oidc_session.added' AND payload->>'sessionID' = ${text(sitzungsId)})`;
const anfrageMit = (hinweis) =>
  `aggregate_type = 'auth_request' AND aggregate_id IN (SELECT aggregate_id FROM eventstore.events2
     WHERE event_type = 'auth_request.added' AND payload->>'login_hint' = ${text(hinweis)})`;
await vorTagen(60, ereignis(friedas[0]));
await vorTagen(40, ereignis(friedas[1]));
await vorTagen(60, ereignis(gerdas[0]));
await vorTagen(40, ereignis(gerdas[1]));
await vorTagen(10, ereignis(gerdas[2]));
await vorTagen(3, ereignis(gerdas[3]));
await vorTagen(70, ablauf('session', damals.sessionId));
await vorTagen(70, tokenAblauf(damals.sessionId)); // davon 30 Tage bis zum Ende des Refresh-Tokens
await vorTagen(40, ablauf('session', abgelaufen.sessionId));
await vorTagen(8, ablauf('session', ohnePerson.sessionId));
await vorTagen(10, ablauf('session', neulich.sessionId));
await vorTagen(8, anfrageMit(VERTIPPT));

/** Was verschwinden soll, unabhängig vom Werkzeug bestimmt: Ereignis → Angabe. */
const FAELLIG = new Map(
  (
    await sql(`
      SELECT aggregate_id || '/' || sequence AS ereignis,
             CASE aggregate_type WHEN 'user' THEN 'encodedHash' WHEN 'session' THEN 'user_agent'
                                 WHEN 'oidc_session' THEN 'userAgent' ELSE 'login_hint' END AS angabe
        FROM eventstore.events2
       WHERE (${ereignis(friedas[0])}) OR (${ereignis(gerdas[0])}) OR (${ereignis(gerdas[1])})
          OR (event_type = 'session.added' AND aggregate_id = ANY(${liste([damals.sessionId, abgelaufen.sessionId, ohnePerson.sessionId])}))
          OR (event_type = 'oidc_session.added' AND ${tokenAblauf(damals.sessionId)})
          OR (event_type = 'auth_request.added' AND ${anfrageMit(VERTIPPT)})`)
  ).map((zeile) => [zeile.ereignis, zeile.angabe]),
);
pruefe(FAELLIG.size === 8, `Acht Ereignisse sind fällig (${FAELLIG.size})`);

await warteBis('Alle Aufträge der beiden Konten erledigt', 420, async () => {
  const auftraege = await sql(
    `SELECT state IN ('completed', 'cancelled', 'discarded') AS erledigt FROM queue.river_job
      WHERE args->'aggregate'->>'id' = ANY(${liste([frieda.id, gerda.id])})`,
  );
  return auftraege.length >= 3 && auftraege.every((auftrag) => auftrag.erledigt);
});

const ABGELAUFENES = {
  'Friedas Hash aus der App': friedas[0].hash,
  'Gerdas erster Hash': gerdas[0].hash,
  'Gerdas zweiter Hash': gerdas[1].hash,
  'IP-Adresse des alten Geräts': ALTES_GERAET.ip,
  'Browser des alten Geräts': ALTES_GERAET.browser,
  'Kennung des alten Geräts': frieda.fingerabdruck,
  'fremde Adresse aus der alten Anfrage': VERTIPPT,
};
const BLEIBENDES = {
  'Friedas gültiger Hash': friedas[1].hash,
  'Gerdas dritter Hash (Frist läuft noch)': gerdas[2].hash,
  'Gerdas gültiger Hash': gerdas[3].hash,
  'IP-Adresse des jetzigen Geräts': JETZIGES_GERAET.ip,
  'Browser des jetzigen Geräts': JETZIGES_GERAET.browser,
  'Kennung des jetzigen Geräts': JETZIGES_GERAET.fingerabdruck,
  'fremde Adresse aus der neuen Anfrage': EBEN_ERST,
};
await aendere('ANALYZE;');
const vorDenFristen = await alles();
for (const [was, wert] of Object.entries({ ...ABGELAUFENES, ...BLEIBENDES })) {
  pruefe(stehtDrin(vorDenFristen, wert), `Vorher zu finden: ${was}`);
}

const [{ stand: standBestand }] = await sql(
  'SELECT max(position)::text AS stand FROM eventstore.events2',
);
/** Alle Ereignisse bis hierher mit Inhalt und allem Übrigen. */
const ereignisse = async () =>
  new Map(
    (
      await sql(`
        SELECT aggregate_id || '/' || sequence AS ereignis, payload AS inhalt, concat_ws('|', instance_id,
                 aggregate_type, event_type, revision, created_at, creator, owner, position, in_tx_order) AS rest
          FROM eventstore.events2 WHERE position <= ${standBestand}`)
    ).map(({ ereignis: name, ...zeile }) => [name, zeile]),
  );
const vorherEreignisse = await ereignisse();
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Die Namen aller Ereignisse, die nicht mehr so sind wie vor dem Lauf. */
const veraendert = async () => {
  const jetzt = await ereignisse();
  const namen = [...vorherEreignisse.keys()].filter(
    (name) => !gleich(jetzt.get(name), vorherEreignisse.get(name)),
  );
  return { jetzt, namen: jetzt.size === vorherEreignisse.size ? namen : ['andere Anzahl'] };
};

abschnitt('Fristen: Probe');
const BESTAND = { SCHWAERZUNG_UMFANG: 'bestand' };
const fristProbe = await werkzeug(BESTAND);
const { zuAendern } = fristProbe.bericht;
pruefe(fristProbe.code === 0, 'Probe ohne Hindernisse');
pruefe(
  gleich(zuAendern?.ereignisse, {
    passwortHashes: 3,
    sitzungen: 2,
    token: 1,
    sitzungenOhnePerson: 1,
    anmeldeanfragen: 1,
  }),
  'Je Gruppe die erwartete Zahl',
);
pruefe(
  zuAendern?.['projections.sessions8'] === 2 && zuAendern?.['projections.auth_requests'] === 1,
  'dazu zwei Sitzungen und eine Anfrage in den Tabellen',
);
pruefe(zuAendern?.['queue.river_job'] >= 1, 'und die Meldung zum alten Passwortwechsel');
const FRIST_ERNST = {
  ...BESTAND,
  SCHWAERZUNG_MODUS: 'schwaerzen',
  SCHWAERZUNG_STICHTAG: String(fristProbe.bericht.stichtag),
  SCHWAERZUNG_ERWARTET: String(zuAendern?.gesamt),
};
const fristFalsch = await werkzeug({ ...FRIST_ERNST, SCHWAERZUNG_ERWARTET: '7' });
const { SCHWAERZUNG_STICHTAG: _stichtag, ...ohneStichtag } = FRIST_ERNST;
const fristOhneStichtag = await werkzeug(ohneStichtag);
pruefe(
  fristFalsch.code === 1 && fristOhneStichtag.code === 1,
  'Falsche Zahl und fehlender Stichtag brechen ab',
);
pruefe((await veraendert()).namen.length === 0, 'Bis hierher nichts geändert');

abschnitt('Fristen: Ernstlauf, während ZITADEL läuft');
const fristErnst = await werkzeug(FRIST_ERNST);
pruefe(fristErnst.code === 0, 'Der Lauf geht durch');

let refreshToken = laufend.tokens.refresh_token;
/** Alles, was nach den Fristen gelten muss; läuft nach dem Neuaufbau ein zweites Mal. */
async function nachDenFristen() {
  const { jetzt, namen } = await veraendert();
  pruefe(
    gleich(namen.toSorted(), [...FAELLIG.keys()].toSorted()),
    `Geändert sind genau die fälligen Ereignisse (${namen.length})`,
  );
  const nurDieAngabe = [...FAELLIG].every(([name, angabe]) => {
    const { [angabe]: alt, ...vorher } = vorherEreignisse.get(name).inhalt;
    const { [angabe]: neu, ...nachher } = jetzt.get(name)?.inhalt ?? {};
    const ersetzt = angabe === 'encodedHash' ? neu === 'geschwaerzt' : neu === undefined;
    const rest = (inhalt) => Object.entries(inhalt).toSorted();
    return (
      alt !== undefined &&
      ersetzt &&
      gleich(rest(vorher), rest(nachher)) &&
      vorherEreignisse.get(name).rest === jetzt.get(name)?.rest
    );
  });
  pruefe(nurDieAngabe, 'und an ihnen nur die eine Angabe');

  const bestand = await alles();
  for (const [was, wert] of Object.entries(ABGELAUFENES)) {
    pruefe(!stehtDrin(bestand, wert), `Nicht mehr zu finden: ${was}`);
  }
  for (const [was, wert] of Object.entries(BLEIBENDES)) {
    pruefe(stehtDrin(bestand, wert), `Weiter da: ${was}`);
  }

  pruefe((await sitzung(friedaHeute)).ok, 'Frieda meldet sich mit ihrem Passwort an');
  pruefe(Boolean((await anmelden(friedaHeute, AIPFAD)).tokens.id_token), 'auch an einer App');
  for (const [i, passwort] of gerdasPasswoerter.entries()) {
    const gilt = i === gerdasPasswoerter.length - 1;
    pruefe(
      (await sitzung(gerda, passwort)).ok === gilt,
      `Gerdas Passwort ${i + 1} ${gilt ? 'gilt' : 'gilt nicht'}`,
    );
  }
  const [{ gesetzt }] = await sql(
    `SELECT count(*)::int AS gesetzt FROM auth.users3
      WHERE id = ANY(${liste([frieda.id, gerda.id])}) AND password_set`,
  );
  pruefe(gesetzt === 2, 'Für ZITADEL haben beide ein Passwort');

  // Laufende Sitzung: Token erneuern und damit an einer weiteren App anmelden.
  const erneuert = await token(HUB, { grant_type: 'refresh_token', refresh_token: refreshToken });
  refreshToken = erneuert.refresh_token;
  pruefe(Boolean(erneuert.access_token), 'Die laufende Anmeldung am Hub erneuert ihr Token');
  const ohnePasswort = await anmeldeApp(
    'POST',
    `/v2/oidc/auth_requests/${await anfrage(AIPFAD, frieda.adresse)}`,
    { session: { sessionId: laufend.sessionId, sessionToken: laufend.sessionToken } },
  );
  pruefe(ohnePasswort.ok, 'Die laufende Sitzung meldet ohne Passwort an einer weiteren App an');
  const zeilen = await sql(
    `SELECT id, user_agent_ip AS ip FROM projections.sessions8
      WHERE id = ANY(${liste([abgelaufen.sessionId, ohnePerson.sessionId, laufend.sessionId])})`,
  );
  const ip = new Map(zeilen.map((zeile) => [zeile.id, zeile.ip]));
  pruefe(
    ip.get(laufend.sessionId) === JETZIGES_GERAET.ip &&
      ip.get(abgelaufen.sessionId) === null &&
      ip.get(ohnePerson.sessionId) === null,
    'Nur die laufende Sitzung nennt noch ein Gerät',
  );

  const nochmal = await werkzeug(BESTAND);
  pruefe(
    nochmal.code === 0 && nochmal.bericht.zuAendern?.gesamt === 0,
    'Zweiter Lauf: nichts mehr fällig',
  );
}
await nachDenFristen();

const fristAusgaben = [fristProbe, fristFalsch, fristOhneStichtag, fristErnst]
  .map((l) => l.alles)
  .join('\n')
  .toLowerCase();
pruefe(
  [
    ...Object.values({ ...ABGELAUFENES, ...BLEIBENDES }),
    ...[frieda, gerda].flatMap((p) => [p.id, p.adresse]),
    ...[damals, abgelaufen, ohnePerson, neulich, laufend].map((s) => s.sessionId),
  ].every((wert) => !stehtDrin(fristAusgaben, wert)),
  'Die Ausgabe des Werkzeugs nennt keinen Wert und keine Kennung',
);

// --- 5. Neuaufbau der Projektionen ------------------------------------------------------------------

abschnitt('ZITADEL baut seine Tabellen aus den Ereignissen neu auf');
// Erst zur Ruhe kommen lassen: Verpasst eine Projektion ein Ereignis, holt ZITADEL es
// im nächsten Takt nach (60 s). Sonst kann der Zeilenvergleich unten danebenliegen.
await new Promise((weiter) => setTimeout(weiter, 65_000));
await compose('stop', 'konto');
// Nur Projektionen mit eigener Tabelle. Die übrigen verschicken Mails und
// Meldungen; die setzt auch im Ernstfall niemand zurück.
const projektionen = await sql(
  `SELECT projection_name AS name, position::text AS position FROM projections.current_states
    WHERE to_regclass(projection_name) IS NOT NULL AND instance_id <> '' ORDER BY 1`,
);
const namen = liste(projektionen.map((p) => p.name));
const tabellen = (
  await sql(`
    SELECT n.nspname || '.' || c.relname AS name
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE c.relkind = 'r' AND n.nspname IN ('projections', 'auth', 'adminapi')
       AND EXISTS (SELECT 1 FROM unnest(${namen}) p
                    WHERE n.nspname || '.' || c.relname = p OR starts_with(n.nspname || '.' || c.relname, p || '_'))`)
).map((zeile) => zeile.name);
const zeilenVon = async () => {
  const gezaehlt = await sql(
    tabellen
      .filter((name) => /\.(users|login_names|sessions|user_|auth_requests|orgs|apps)/.test(name))
      .map((name) => `SELECT ${text(name)} AS name, count(*)::int AS anzahl FROM ${name}`)
      .join(' UNION ALL '),
  );
  return new Map(gezaehlt.map((zeile) => [zeile.name, zeile.anzahl]));
};
const zeilenVorher = await zeilenVon();
const [{ jetzt: beginn }] = await sql('SELECT now()::text AS jetzt');
// Leere Tabellen allein füllt ZITADEL nicht: Es projiziert nur für Instanzen, die
// schon eine Anfrage beantwortet haben, und findet ohne Tabellen keine Instanz.
// Vollständig baut es eine Projektion beim Start, wenn ihr Aufbau noch aussteht oder
// gescheitert ist, so auch nach einem Update mit neuer Tabelle. Darum bekommt jede
// geleerte Projektion den Vermerk, den ZITADEL selbst nach einem Fehlschlag schreibt.
//
// DELETE statt TRUNCATE: In v4.20.5 fehlt dem TRUNCATE-Trigger von ZITADEL
// (projections.delete_table_counts) das RETURN, er bricht immer ab.
await aendere(`
  BEGIN;
  ${tabellen.map((name) => `DELETE FROM ${name};`).join('\n  ')}
  DELETE FROM projections.current_states WHERE projection_name = ANY(${namen});
  INSERT INTO eventstore.events2 (instance_id, aggregate_type, aggregate_id, event_type, sequence,
      revision, created_at, payload, creator, owner, position, in_tx_order)
    SELECT instance_id, aggregate_type, aggregate_id, 'system.migration.failed',
           (SELECT max(m.sequence) FROM eventstore.events2 m WHERE m.instance_id = e.instance_id
               AND m.aggregate_type = e.aggregate_type AND m.aggregate_id = e.aggregate_id)
             + row_number() OVER (ORDER BY sequence),
           revision, now(), payload, creator, owner, extract(epoch FROM clock_timestamp()),
           row_number() OVER (ORDER BY sequence)
      FROM eventstore.events2 e
     WHERE event_type = 'system.migration.done' AND payload->>'name' = ANY(${namen});
  DELETE FROM eventstore.unique_constraints
   WHERE unique_type IN ('migration_started', 'migration_done') AND unique_field = ANY(${namen});
  COMMIT;`);
console.log(`${projektionen.length} Projektionen, ${tabellen.length} Tabellen geleert`);
await compose('start', 'konto');

await warteBis('Alle Projektionen sind wieder auf dem alten Stand', 300, async () => {
  const neu = new Map(
    (
      await sql(
        'SELECT projection_name AS name, position::text AS position FROM projections.current_states',
      )
    ).map((p) => [p.name, Number(p.position)]),
  );
  const fehlen = projektionen.filter((p) => !((neu.get(p.name) ?? -1) >= Number(p.position)));
  if (fehlen.length > 0) throw new Error(`fehlen: ${fehlen.map((p) => p.name).join(', ')}`);
  return true;
});
pruefe(true, 'Alle Projektionen sind wieder auf dem alten Stand');
const anders = [...(await zeilenVon())]
  .filter(([name, anzahl]) => anzahl !== zeilenVorher.get(name))
  .map(([name, anzahl]) => ` ${name}: ${anzahl} statt ${zeilenVorher.get(name)}`);
pruefe(
  zeilenVorher.size > 0 && anders.length === 0,
  `Konten, Namen, Sitzungen und Anfragen: gleich viele Zeilen${anders}`,
);
const gescheitert = await sql(
  `SELECT DISTINCT projection_name AS name FROM projections.failed_events2 WHERE last_failed >= ${text(beginn)}`,
);
pruefe(
  gescheitert.length === 0,
  `Kein Ereignis ist beim Neuaufbau gescheitert${gescheitert.map((z) => ` ${z.name}`).join('')}`,
);
await warteBis(
  'ZITADEL antwortet',
  120,
  async () => (await admin('GET', '/admin/v1/orgs/default')).ok,
);

abschnitt('Nach dem Neuaufbau gilt alles noch einmal');
await nachSchwaerzung();
await nachDenFristen();

empfaenger.closeAllConnections();
empfaenger.close();
console.log(fehler === 0 ? '\nFertig, ohne Fehler.' : `\nFertig mit ${fehler} Fehler(n).`);
process.exit(fehler === 0 ? 0 : 1);
