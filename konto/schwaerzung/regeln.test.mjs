import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  OhneRegel,
  anmeldenamen,
  merkmale,
  neuerKontext,
  platzhalterAdresse,
  schwaerze,
} from './regeln.mjs';

const ID = '123456789012345678';
const geheim = (wert) => ({ CryptoType: 0, Algorithm: 'aes', KeyID: 'k', Crypted: wert });

/** Wie die Datenbank die Änderung anwendet: (payload - weg) || ersatz. */
function nachher(art, inhalt, kontext = neuerKontext(ID)) {
  const aenderung = schwaerze(art, inhalt, kontext);
  if (!aenderung) return inhalt;
  const rest = Object.fromEntries(
    Object.entries(inhalt).filter(([angabe]) => !aenderung.weg.includes(angabe)),
  );
  return { ...rest, ...aenderung.ersatz };
}

test('Anlegen: Name, Adresse, Anschrift und Passwort-Hash verschwinden', () => {
  const vorher = {
    userName: 'ada@example.org',
    firstName: 'Ada',
    lastName: 'Beispiel',
    nickName: 'A',
    displayName: 'Ada Beispiel',
    preferredLanguage: 'de',
    gender: 1,
    email: 'ada@example.org',
    phone: '+491700000000',
    country: 'DE',
    streetAddress: 'Musterweg 1',
    encodedHash: '$argon2id$v=19$m=1,t=1,p=1$salz$hash',
    changeRequired: false,
    userAgentID: 'geraet-a',
  };
  assert.deepEqual(nachher('user.human.added', vorher), {
    userName: platzhalterAdresse(ID),
    firstName: 'geschwaerzt',
    lastName: 'geschwaerzt',
    nickName: 'geschwaerzt',
    displayName: 'geschwaerzt',
    preferredLanguage: 'und',
    gender: 0,
    email: platzhalterAdresse(ID),
    changeRequired: false,
    userAgentID: 'geschwaerzt-1',
  });
});

test('Profil geändert: Es bleibt immer eine Angabe, sonst bricht der Neuaufbau ab', () => {
  for (const vorher of [
    { firstName: 'Ada' },
    { lastName: 'B' },
    { nickName: 'A' },
    { displayName: 'Ada B' },
    { preferredLanguage: 'en' },
    { gender: 2 },
  ]) {
    assert.equal(Object.keys(nachher('user.human.profile.changed', vorher)).length, 1);
  }
});

test('Codes: Inhalt weg, Frist und „schon ausgegeben“ bleiben (sonst ginge wieder Mail hinaus)', () => {
  assert.deepEqual(
    nachher('user.human.password.code.added', {
      code: geheim('eA=='),
      expiry: 3600000000000,
      code_returned: true,
      url_template: 'https://example.org/{{.Code}}',
      notificationType: 0,
    }),
    { expiry: 3600000000000, code_returned: true, notificationType: 0 },
  );
});

test('Anmeldung: Gerät, Sprache und IP-Adresse verschwinden', () => {
  assert.deepEqual(
    nachher('session.added', {
      user_agent: { fingerprint_id: 'f', ip: '192.0.2.7', description: 'Firefox', header: {} },
    }),
    {},
  );
  assert.deepEqual(
    nachher('oidc_session.added', {
      userID: ID,
      sessionID: '2',
      userAgent: { ip: '192.0.2.7' },
      preferredLanguage: 'de',
      scope: ['openid'],
    }),
    { userID: ID, sessionID: '2', scope: ['openid'] },
  );
  assert.deepEqual(
    nachher('user.human.password.check.succeeded', {
      id: '5',
      userAgentID: 'geraet-a',
      userAgent: 'Firefox',
      acceptLanguage: 'de',
      remoteIP: '192.0.2.7',
    }),
    { id: '5', userAgentID: 'geschwaerzt-1' },
  );
  assert.deepEqual(nachher('session.metadata.set', { metadata: { notiz: 'eA==' } }), {
    metadata: {},
  });
  assert.deepEqual(
    nachher('auth_request.added', { client_id: 'c', login_hint: 'ada@example.org' }),
    {
      client_id: 'c',
    },
  );
});

test('Browserkennungen: je Konto durchgezählt, gleiche bleiben gleich', () => {
  const kontext = neuerKontext(ID);
  const kennungen = ['a', 'b', 'a'].map(
    (userAgentID) => nachher('user.human.signed.out', { userAgentID }, kontext).userAgentID,
  );
  assert.deepEqual(kennungen, ['geschwaerzt-1', 'geschwaerzt-2', 'geschwaerzt-1']);
});

test('Passkey: Schlüssel und Name weg, Kennung bleibt (Primärschlüssel beim Neuaufbau)', () => {
  assert.deepEqual(
    nachher('user.human.passwordless.token.verified', {
      webAuthNTokenId: '7',
      keyId: 'eA==',
      publicKey: 'eA==',
      attestationType: 'none',
      aaguid: 'eA==',
      signCount: 0,
      webAuthNTokenName: 'Adas Schlüssel',
    }),
    { webAuthNTokenId: '7', signCount: 0 },
  );
});

test('Ein zweiter Durchgang ändert nichts', () => {
  const faelle = [
    [
      'user.human.added',
      { userName: 'a@example.org', firstName: 'A', preferredLanguage: 'de', gender: 1 },
    ],
    ['user.human.signed.out', { userAgentID: 'geraet-a' }],
    ['user.metadata.set', { key: 'notiz', value: 'eA==' }],
    ['session.metadata.set', { metadata: { a: 'eA==' } }],
  ];
  for (const [art, vorher] of faelle) {
    assert.equal(schwaerze(art, nachher(art, vorher), neuerKontext(ID)), null, art);
  }
});

test('Ereignisse ohne Inhalt bleiben, wie sie sind', () => {
  for (const art of [
    'user.removed',
    'user.locked',
    'session.terminated',
    'user.human.email.verified',
  ]) {
    assert.equal(schwaerze(art, null, neuerKontext(ID)), null);
    assert.equal(schwaerze(art, {}, neuerKontext(ID)), null);
  }
});

test('Unbekanntes hält an und nennt Art und Angabe, nie den Wert', () => {
  const meldung = (art, inhalt) => {
    try {
      schwaerze(art, inhalt, neuerKontext(ID));
    } catch (fehler) {
      assert.ok(fehler instanceof OhneRegel);
      return fehler.message;
    }
    return assert.fail('kein Abbruch');
  };
  assert.equal(
    meldung('user.human.externalidp.added', { displayName: 'Ada' }),
    'Ereignisart user.human.externalidp.added',
  );
  assert.equal(meldung('user.human.added', { hobby: 'Ada' }), 'Angabe hobby in user.human.added');
  // Geerbte Namen zählen nicht als Regel.
  assert.equal(
    meldung('user.human.added', { constructor: 'Ada' }),
    'Angabe constructor in user.human.added',
  );
  assert.equal(meldung('user.human.added', ['Ada']), 'Angabe (kein Objekt) in user.human.added');
});

test('Merkmale: Adressen, Telefon, Hashes; keine Namen, keine Platzhalter', () => {
  assert.deepEqual(
    merkmale({ userName: 'ada@example.org', firstName: 'Ada', phone: '+491700000000' }),
    ['ada@example.org', '+491700000000'],
  );
  assert.deepEqual(merkmale({ userName: 'ada', encodedHash: '$argon2id$x' }), ['$argon2id$x']);
  assert.deepEqual(merkmale({ login_hint: 'ada@example.org' }), ['ada@example.org']);
  assert.deepEqual(
    merkmale({ userName: platzhalterAdresse(ID), email: platzhalterAdresse(ID) }),
    [],
  );
  assert.deepEqual(merkmale(null), []);
});

test('Anmeldenamen: Benutzername und Adresse, nach der Schwärzung keine mehr', () => {
  assert.deepEqual(anmeldenamen({ userName: 'ada', email: 'ada@example.org' }), [
    'ada',
    'ada@example.org',
  ]);
  assert.deepEqual(anmeldenamen({ userName: platzhalterAdresse(ID) }), []);
  assert.deepEqual(anmeldenamen({ checkedAt: 'x' }), []);
});
