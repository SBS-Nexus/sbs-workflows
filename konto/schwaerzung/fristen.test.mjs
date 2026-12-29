import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FRISTEN_TAGE,
  Unklar,
  anfragefrist,
  ersetzteHashes,
  faellig,
  kuerze,
  pruefeBestand,
  sitzungsfrist,
  tokenfrist,
} from './fristen.mjs';
import { OhneRegel, PLATZHALTER } from './regeln.mjs';

const TAG = 86_400_000;
const NANO = 1e6; // je Millisekunde
const START = Date.UTC(2026, 0, 1);
/** Zeitpunkt in Tagen nach dem Anfang. */
const tag = (n) => new Date(START + n * TAG);
let folge = 0;
const ereignis = (art, am, inhalt = null) => ({
  art,
  am: tag(am),
  inhalt,
  folge: String((folge += 1)),
});
const hash = (art, am, wert) => ereignis(`user.human.${art}`, am, { encodedHash: wert });

test('ersetzte Hashes: alle außer dem jüngsten, ab dem Zeitpunkt des Ersetzens', () => {
  const verlauf = [
    hash('added', 0, 'h1'),
    hash('password.changed', 5, 'h2'),
    hash('password.hash.updated', 9, 'h3'),
  ];
  assert.deepEqual(
    ersetzteHashes(verlauf).map((e) => [e.ereignis.inhalt.encodedHash, e.beginn]),
    [
      ['h1', tag(5)],
      ['h2', tag(9)],
    ],
  );
  assert.deepEqual(ersetzteHashes(verlauf.slice(0, 1)), []);
  assert.deepEqual(ersetzteHashes([]), []);
});

test('ersetzte Hashes: schon Ersetztes und der gültige Wert zählen nicht noch einmal', () => {
  const verlauf = [
    hash('added', 0, PLATZHALTER),
    hash('password.changed', 1, 'gleich'),
    hash('password.changed', 2, 'alt'),
    hash('password.changed', 3, 'gleich'),
  ];
  assert.deepEqual(
    ersetzteHashes(verlauf).map((e) => e.ereignis.inhalt.encodedHash),
    ['alt'],
  );
});

test('ersetzte Hashes: hält an, wenn der gültige nicht feststeht', () => {
  const a = hash('added', 0, 'h1');
  const b = hash('password.changed', 1, 'h2');
  assert.throws(() => ersetzteHashes([b, a]), Unklar);
  assert.throws(() => ersetzteHashes([a, hash('password.changed', 1, PLATZHALTER)]), Unklar);
  // „10“ steht als Text vor „9“, zählt aber danach.
  assert.equal(
    ersetzteHashes([
      { ...a, folge: '9' },
      { ...b, folge: '10' },
    ]).length,
    1,
  );
});

test('Sitzung: Abmeldung oder Ablauf, je nachdem, was zuerst kam', () => {
  const person = ereignis('session.user.checked', 0, { userID: 'p' });
  const dauer = (am, tage) => ereignis('session.lifetime.set', am, { lifetime: tage * TAG * NANO });
  const beginn = (...mehr) => sitzungsfrist([ereignis('session.added', 0), person, ...mehr]);

  assert.deepEqual(beginn(dauer(0, 10)), { gruppe: 'sitzungen', beginn: tag(10) });
  assert.deepEqual(beginn(dauer(0, 10), ereignis('session.terminated', 4)).beginn, tag(4));
  assert.deepEqual(beginn(dauer(0, 10), ereignis('session.terminated', 40)).beginn, tag(10));
  // Eine Anmeldung in derselben Sitzung verlängert sie.
  assert.deepEqual(beginn(dauer(0, 10), dauer(8, 10)).beginn, tag(18));
  assert.deepEqual(beginn(ereignis('session.terminated', 4)).beginn, tag(4));
  // Ohne Ablauf gilt sie bis zur Abmeldung.
  assert.equal(beginn().beginn, null);
});

test('Sitzung ohne geprüfte Person: ab dem letzten Ereignis, nie vor dem Ablauf', () => {
  const ohne = [ereignis('session.added', 0), ereignis('session.token.set', 1)];
  assert.deepEqual(sitzungsfrist(ohne), { gruppe: 'sitzungenOhnePerson', beginn: tag(1) });
  const mitDauer = [...ohne, ereignis('session.lifetime.set', 1, { lifetime: 3 * TAG * NANO })];
  assert.deepEqual(sitzungsfrist(mitDauer).beginn, tag(4));
});

test('Token: erst wenn weder Zugriff noch Erneuern mehr geht', () => {
  const zugriff = (am) => ereignis('oidc_session.access_token.added', am, { lifetime: TAG * NANO });
  const neu = ereignis('oidc_session.refresh_token.added', 0, {
    lifetime: 90 * TAG * NANO,
    idleLifetime: 30 * TAG * NANO,
  });
  const erneuert = (am) =>
    ereignis('oidc_session.refresh_token.renewed', am, { idleLifetime: 30 * TAG * NANO });
  const beginn = (...mehr) => tokenfrist([ereignis('oidc_session.added', 0), ...mehr]).beginn;

  assert.deepEqual(beginn(), tag(0));
  assert.deepEqual(beginn(zugriff(0)), tag(1));
  assert.deepEqual(beginn(zugriff(0), neu), tag(30));
  assert.deepEqual(beginn(zugriff(0), neu, erneuert(20), zugriff(20)), tag(50));
  // Die Höchstdauer gilt auch bei ständiger Nutzung, das letzte Zugriffstoken noch zu Ende.
  assert.deepEqual(beginn(neu, erneuert(80), zugriff(80)), tag(90));
  assert.deepEqual(beginn(neu, erneuert(89.5), zugriff(89.5)), tag(90.5));
  const widerruf = ereignis('oidc_session.refresh_token.revoked', 3);
  assert.deepEqual(beginn(zugriff(0), neu, widerruf), tag(3));
});

test('eine Dauer, die keine Zahl ist, hält an', () => {
  const kaputt = (art) => ereignis(art, 0, { lifetime: '1h', idleLifetime: '1h' });
  assert.throws(
    () => sitzungsfrist([ereignis('session.added', 0), kaputt('session.lifetime.set')]),
    Unklar,
  );
  for (const art of ['access_token', 'refresh_token']) {
    assert.throws(
      () => tokenfrist([ereignis('oidc_session.added', 0), kaputt(`oidc_session.${art}.added`)]),
      Unklar,
    );
  }
});

test('Anmeldeanfrage: nur ohne Erfolg, ab dem letzten Ereignis', () => {
  const offen = [ereignis('auth_request.added', 0, { login_hint: 'x' })];
  assert.deepEqual(anfragefrist(offen), { gruppe: 'anmeldeanfragen', beginn: tag(0) });
  assert.deepEqual(anfragefrist([...offen, ereignis('auth_request.failed', 2)]).beginn, tag(2));
  assert.equal(anfragefrist([...offen, ereignis('auth_request.succeeded', 2)]), null);
});

test('fällig: genau mit Ablauf der Frist, nie ohne Ende', () => {
  for (const [gruppe, tage] of Object.entries(FRISTEN_TAGE)) {
    assert.equal(faellig({ gruppe, beginn: tag(0) }, tag(tage)), true, gruppe);
    assert.equal(
      faellig({ gruppe, beginn: tag(0) }, new Date(tag(tage).getTime() - 1)),
      false,
      gruppe,
    );
    assert.equal(faellig({ gruppe, beginn: null }, tag(10_000)), false, gruppe);
  }
});

test('kürzen: nur die Angabe mit Frist, beim Hash ein Platzhalter', () => {
  assert.deepEqual(kuerze('user.human.added', { userName: 'n', email: 'e', encodedHash: 'h' }), {
    weg: [],
    ersatz: { encodedHash: PLATZHALTER },
  });
  assert.deepEqual(kuerze('session.added', { user_agent: { ip: '192.0.2.1' } }), {
    weg: ['user_agent'],
    ersatz: {},
  });
  assert.deepEqual(kuerze('auth_request.added', { client_id: 'c', login_hint: 'x' }), {
    weg: ['login_hint'],
    ersatz: {},
  });
  // Ein zweiter Lauf findet nichts mehr, und ohne Passwort bleibt „ohne Passwort“.
  for (const encodedHash of [PLATZHALTER, '']) {
    assert.equal(kuerze('user.human.password.changed', { encodedHash }), null);
  }
  assert.equal(kuerze('user.human.added', { userName: 'n' }), null);
  assert.equal(kuerze('session.added', null), null);
  assert.equal(kuerze('session.terminated', null), null);
});

test('Unbekanntes und Angaben am falschen Ort halten an', () => {
  assert.throws(() => pruefeBestand('session.neu', null), OhneRegel);
  assert.throws(() => pruefeBestand('session.added', 'neu'), OhneRegel);
  assert.throws(() => kuerze('session.added', { neu: 1 }), OhneRegel);
  // Für sich bekannt, aber hier ohne Frist: ein Hash aus der Zeit vor v2.
  assert.throws(() => pruefeBestand('user.human.added', 'secret'), OhneRegel);
  assert.doesNotThrow(() => pruefeBestand('session.added', 'user_agent'));
  assert.doesNotThrow(() => pruefeBestand('session.terminated', null));
});
