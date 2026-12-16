import assert from 'node:assert/strict';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person, Rolle } from '../../domain/organisation/regeln.ts';
import { beendeMitgliedschaften, kontext, ladeEin, legeAn, loeseEin, type OrgKontext } from '../organisation/dienst.ts';
import { diensttoken, kontotoken } from '../organisation/dienstkonto.ts';
import { legeTeamAn, team } from '../organisation/teams.ts';
import { abgleichLauf, kontoAbgleich } from './konto-abgleich.ts';
import { kontoAuskunft } from './konto-auskunft.ts';
import { sitzungGesperrt } from './sperrliste.ts';

/**
 * Abgleich gegen echtes Postgres und ein nachgebildetes Konto, das über HTTP
 * antwortet wie ZITADEL v4.20.5: mit Token je Zielgruppe, Rolle, Historie und
 * seinen Störungen. Zwei Versprechen stehen hier auf dem Prüfstand:
 * Ein verpasstes Löschereignis wird nachgeholt, und ein gestörtes Konto kostet
 * niemanden die Mitgliedschaft. Braucht `TEST_DATABASE_URL` mit angewandten
 * Migrationen; leert die Tabellen vor jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const person = (n: number, name: string, zweiFaktoren = false): Person => ({
  sub: `36123456789012345${n}`,
  name,
  email: `person${n}@firma.example`,
  emailBestaetigt: true,
  zweiFaktoren,
});
const ADA = person(1, 'Ada Admin', true);
const LENA = person(2, 'Lena Lernend');
const LIO = person(3, 'Lio Lernend');
const ZOE = person(4, 'Zoe Lernend');

// --- Das nachgebildete Konto --------------------------------------------------

type Stoerung =
  /** Die Datenbank des Kontos scheitert: ZITADEL meldet jedes Konto als „nicht gefunden“. */
  | 'datenbank'
  /** Das Dienstkonto hat keine Rolle: 404 „membership not found“ für Konten, die es gibt. */
  | 'ohne-rolle'
  /** Der Aufruf landet bei einer unbekannten Instanz: 404 ohne Kennung. */
  | 'falsche-instanz'
  | 'fehler-500'
  /** Keine Antwort bis zum Zeitlimit. */
  | 'haengt'
  /** Die Verbindung reißt ab. */
  | 'abbruch'
  /** Kein Token für das Dienstkonto. */
  | 'kein-token'
  /** Leer neu aufgesetzt: Konten und Historie fehlen. */
  | 'leer';

/** Konto → jüngstes Ereignis; ein gelöschtes Konto hat `user.removed`. */
let konten: Map<string, string>;
let stoerung: Stoerung | null;
/** Ab der wievielten Kontoabfrage die Störung beginnt. */
let gestoertAb: number;
let abfragen: number;
const GELOESCHT_UM = '2026-12-14T09:30:00.500Z';
const API_ZIELGRUPPE = 'urn:zitadel:iam:org:project:id:zitadel:aud';

const antworte = (antwort: ServerResponse, status: number, inhalt: unknown) => {
  antwort.writeHead(status, { 'content-type': 'application/json' });
  antwort.end(typeof inhalt === 'string' ? inhalt : JSON.stringify(inhalt));
};
const nichtGefunden = (antwort: ServerResponse, id: string, message: string) =>
  antworte(antwort, 404, { code: 5, message: `${message} (${id})`, details: [{ id, message }] });

async function lies(anfrage: IncomingMessage): Promise<string> {
  let text = '';
  for await (const teil of anfrage) text += teil;
  return text;
}

async function konto(anfrage: IncomingMessage, antwort: ServerResponse): Promise<void> {
  const pfad = anfrage.url ?? '';
  if (pfad === '/.well-known/openid-configuration') {
    return antworte(antwort, 200, {
      issuer: KONTO,
      authorization_endpoint: `${KONTO}/oauth/v2/authorize`,
      token_endpoint: `${KONTO}/oauth/v2/token`,
      jwks_uri: `${KONTO}/oauth/v2/keys`,
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['RS256'],
    });
  }
  if (pfad === '/oauth/v2/token') {
    if (stoerung === 'kein-token') return antworte(antwort, 401, { error: 'invalid_client' });
    const scope = new URLSearchParams(await lies(anfrage)).get('scope') ?? '';
    const zielgruppe = scope.split(' ').includes(API_ZIELGRUPPE) ? 'konto' : 'apps';
    return antworte(antwort, 200, { access_token: `token-${zielgruppe}`, token_type: 'Bearer', expires_in: 900 });
  }
  if (anfrage.headers.authorization !== 'Bearer token-konto') {
    return antworte(antwort, 401, { code: 16, message: 'invalid audience', details: [{ id: 'APP-Zxfako' }] });
  }

  const treffer = /^\/(?:management\/v1|v2)\/users\/(\d+)(\/changes\/_search)?$/.exec(pfad);
  const sub = treffer?.[1];
  if (!sub) return antworte(antwort, 404, { code: 5, message: 'Not Found', details: [] });
  const historie = Boolean(treffer[2]);
  if (!historie) abfragen += 1;
  const jetzt = abfragen >= gestoertAb ? stoerung : null;

  if (jetzt === 'haengt') return;
  if (jetzt === 'abbruch') return void anfrage.socket.destroy();
  if (jetzt === 'fehler-500') return antworte(antwort, 500, { code: 13, message: 'Errors.Internal', details: [] });
  if (jetzt === 'falsche-instanz') {
    return antworte(antwort, 404, { code: 5, message: 'unable to set instance using origin', details: [] });
  }
  const juengstes = jetzt === 'leer' ? undefined : konten.get(sub);
  if (historie) {
    if (jetzt === 'ohne-rolle') return nichtGefunden(antwort, 'AUTHZ-cdgFk', 'membership not found');
    const result = juengstes && [{ changeDate: GELOESCHT_UM, eventType: { key: `EventTypes.${juengstes}` } }];
    return antworte(antwort, 200, result ? { result } : {});
  }
  // Wie in ZITADEL: erst suchen, dann die Rolle prüfen.
  if (!juengstes || juengstes === 'user.removed' || jetzt === 'datenbank') {
    return nichtGefunden(antwort, 'QUERY-Dfbg2', 'User could not be found');
  }
  if (jetzt === 'ohne-rolle') return nichtGefunden(antwort, 'AUTHZ-cdgFk', 'membership not found');
  return antworte(antwort, 200, { user: { userId: sub, state: 'USER_STATE_ACTIVE' } });
}

let KONTO = '';
let server: Server;
const NAMEN = [
  'AUTH_ISSUER',
  'AUTH_CLIENT_ID',
  'AUTH_CLIENT_SECRET',
  'HUB_SESSION_SECRET',
  'HUB_URL',
  'PLATTFORM_CLIENT_ID',
  'PLATTFORM_CLIENT_SECRET',
] as const;
const vorher = Object.fromEntries(NAMEN.map((n) => [n, process.env[n]]));
const original = { info: console.info, warn: console.warn, error: console.error };

before(async () => {
  await db.$connect();
  server = createServer((anfrage, antwort) => void konto(anfrage, antwort));
  await new Promise<void>((bereit) => server.listen(0, '127.0.0.1', bereit));
  KONTO = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => {
  server.closeAllConnections();
  server.close();
  for (const n of NAMEN) {
    if (vorher[n] === undefined) delete process.env[n];
    else process.env[n] = vorher[n];
  }
  await db.$disconnect();
});

let lauf = 0;
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
  await db.$executeRawUnsafe('TRUNCATE session_revocations');
  konten = new Map([ADA, LENA, LIO, ZOE].map((p) => [p.sub, 'user.human.password.check.succeeded']));
  stoerung = null;
  gestoertAb = 0;
  abfragen = 0;
  lauf += 1;
  Object.assign(process.env, {
    AUTH_ISSUER: KONTO,
    AUTH_CLIENT_ID: 'hub',
    AUTH_CLIENT_SECRET: 'x'.repeat(32),
    HUB_SESSION_SECRET: 'y'.repeat(32),
    HUB_URL: 'http://127.0.0.1:3210',
    // Je Test ein anderer Client: Das Token liegt sonst noch im Speicher.
    PLATTFORM_CLIENT_ID: `plattform-${lauf}`,
    PLATTFORM_CLIENT_SECRET: 'z'.repeat(32),
  });
});
afterEach(() => {
  Object.assign(console, original);
});

/** Auskunft wie in `starteKontoAbgleich`, nur mit kurzem Zeitlimit. */
const auskunft = () =>
  kontoAuskunft({
    aussteller: KONTO,
    token: () => kontotoken(),
    fetchImpl: (a, init) => fetch(a, init),
    zeitlimitMs: 300,
  });

// --- Organisationen -----------------------------------------------------------

async function organisation(name: string, mitglieder: [Person, Rolle][], admin = ADA): Promise<OrgKontext> {
  const a = await legeAn(db, admin, name);
  assert.ok(a.ok);
  const k = await kontext(db, admin.sub, a.kuerzel);
  assert.ok(k);
  for (const [p, rolle] of mitglieder) {
    const e = await ladeEin(db, k, admin, { rolle, maxNutzungen: 1 });
    assert.ok(e.ok);
    assert.equal((await loeseEin(db, p, e.token)).ok, true);
  }
  return k;
}

/** Alles, was ein Lauf ändern könnte, Zeile für Zeile. */
async function bestand() {
  return {
    mitgliedschaften: await db.membership.findMany({ orderBy: { id: 'asc' } }),
    teams: await db.teamMembership.findMany({ orderBy: { id: 'asc' } }),
    anfragen: await db.offerRequest.findMany({ orderBy: { id: 'asc' } }),
    protokoll: await db.auditEntry.findMany({ orderBy: { id: 'asc' } }),
    vermerke: await db.sessionRevocation.findMany({ orderBy: { sub: 'asc' } }),
  };
}

const mitglieder = async (k: OrgKontext) =>
  (await db.membership.findMany({ where: { organizationId: k.organisationId }, select: { sub: true } }))
    .map((m) => m.sub)
    .sort();

// --- Nachholen ----------------------------------------------------------------

test('eine verpasste Löschung wird nachgeholt: Mitgliedschaften, Teams, Sitzungen, Prüfprotokoll', async () => {
  const eins = await organisation('Eins GmbH', [
    [LENA, 'LEARNER'],
    [LIO, 'LEARNER'],
  ]);
  const zwei = await organisation('Zwei GmbH', [[LENA, 'TEACHER']]);
  const t = await legeTeamAn(db, eins, ADA, 'Vertrieb');
  assert.ok(t.ok);
  const { id: teamId } = (await team(db, eins, ADA, t.kuerzel))!;
  const lena = await db.membership.findFirstOrThrow({ where: { sub: LENA.sub, organizationId: eins.organisationId } });
  await db.teamMembership.create({ data: { teamId, membershipId: lena.id } });

  konten.set(LENA.sub, 'user.removed');
  const e = await kontoAbgleich(db, auskunft());
  assert.deepEqual(e, {
    geprueft: 3,
    geloescht: 1,
    ohneBeleg: 0,
    beendet: 2,
    ohneAdmin: [],
    fehler: [],
    abbruch: null,
  });
  assert.deepEqual(await mitglieder(eins), [ADA.sub, LIO.sub]);
  assert.deepEqual(await mitglieder(zwei), [ADA.sub]);
  assert.equal(await db.teamMembership.count(), 0);

  const eintraege = await db.auditEntry.findMany({ where: { action: 'membership.account-deleted' } });
  assert.equal(eintraege.length, 2);
  for (const eintrag of eintraege) {
    assert.equal(eintrag.actorSub, 'lernpfade-konto');
    assert.ok(!eintrag.summary.includes(LENA.name));
  }
  // Wie beim Ereignis gilt keine Sitzung mehr, die vor der Löschung begann.
  const geloescht = new Date(GELOESCHT_UM).getTime();
  assert.equal(await sitzungGesperrt(db, LENA.sub, geloescht - 1), true);
  assert.equal(await sitzungGesperrt(db, LIO.sub, geloescht - 1), false);

  // Der nächste Lauf findet nichts mehr und schreibt nichts.
  const danach = await bestand();
  assert.equal((await kontoAbgleich(db, auskunft())).geloescht, 0);
  assert.deepEqual(await bestand(), danach);
});

/** Angebotsanfrage einer Person; Mitglied muss sie dafür nicht mehr sein. */
const anfrage = (k: OrgKontext, p: Person) =>
  db.offerRequest.create({
    data: {
      organizationId: k.organisationId,
      seats: 60,
      message: `Gruß, ${p.name}`,
      requestedBySub: p.sub,
      requestedByName: p.name,
    },
  });

test('auch ohne Mitgliedschaft: Der Name fällt aus der Angebotsanfrage, der nächste Lauf fragt nicht mehr danach', async () => {
  const k = await organisation('Eins GmbH', [[LIO, 'LEARNER']]);
  const a = await anfrage(k, LENA);
  // Solange das Konto besteht, bleibt die Anfrage unverändert.
  assert.equal((await kontoAbgleich(db, auskunft())).geprueft, 3);
  assert.deepEqual(await db.offerRequest.findUniqueOrThrow({ where: { id: a.id } }), a);

  konten.set(LENA.sub, 'user.removed');
  const e = await kontoAbgleich(db, auskunft());
  assert.deepEqual([e.geprueft, e.geloescht, e.beendet, e.fehler, e.abbruch], [3, 1, 0, [], null]);
  assert.deepEqual(await db.offerRequest.findUniqueOrThrow({ where: { id: a.id } }), {
    ...a,
    requestedBySub: '',
    requestedByName: '',
    message: null,
  });
  assert.equal(await db.auditEntry.count({ where: { action: 'billing.offer_person_removed' } }), 1);
  assert.equal(await sitzungGesperrt(db, LENA.sub, new Date(GELOESCHT_UM).getTime() - 1), true);

  const danach = await bestand();
  const naechster = await kontoAbgleich(db, auskunft());
  assert.deepEqual([naechster.geprueft, naechster.geloescht], [2, 0]);
  assert.deepEqual(await bestand(), danach);
});

test('auch das einzige Mitglied überhaupt: Die Organisation bleibt ohne Admin', async () => {
  const k = await organisation('Allein GmbH', []);
  konten.set(ADA.sub, 'user.removed');
  const e = await kontoAbgleich(db, auskunft());
  assert.equal(e.beendet, 1);
  assert.deepEqual(e.ohneAdmin, [k.organisationId]);
  assert.equal(await db.organization.count(), 1);
});

test('kommt das Ereignis währenddessen doch noch an, entsteht kein zweiter Eintrag', async () => {
  await organisation('Eins GmbH', [[LENA, 'LEARNER']]);
  konten.set(LENA.sub, 'user.removed');
  const frage = auskunft();
  const e = await kontoAbgleich(db, async (sub) => {
    const befund = await frage(sub);
    if (befund.art === 'geloescht') await beendeMitgliedschaften(db, sub);
    return befund;
  });
  assert.equal(e.geloescht, 1);
  assert.equal(e.beendet, 0);
  assert.equal(await db.auditEntry.count({ where: { action: 'membership.account-deleted' } }), 1);
});

// --- Störungen ----------------------------------------------------------------

const STOERUNGEN: [Stoerung, string][] = [
  ['datenbank', 'Widerspruch'],
  ['ohne-rolle', 'Berechtigung'],
  ['falsche-instanz', 'unerwartete Antwort'],
  ['fehler-500', 'unerwartete Antwort'],
  ['haengt', 'Zeitüberschreitung'],
  ['abbruch', 'nicht erreichbar'],
  ['kein-token', 'Dienstkonto'],
  ['leer', 'auffällig viele'],
];

for (const [art, grund] of STOERUNGEN) {
  test(`gestörtes Konto (${art}) kostet keine Mitgliedschaft und wird gemeldet`, async () => {
    const k = await organisation('Eins GmbH', [
      [LENA, 'LEARNER'],
      [LIO, 'LEARNER'],
      [ZOE, 'LEARNER'],
    ]);
    await anfrage(k, ADA);
    const davor = await bestand();
    assert.equal(davor.mitgliedschaften.length, 4);

    stoerung = art;
    const zeilen: Record<string, unknown>[] = [];
    for (const stufe of ['info', 'warn', 'error'] as const) {
      console[stufe] = (zeile: unknown) => void zeilen.push(JSON.parse(String(zeile)));
    }
    const meldungen: string[] = [];
    await abgleichLauf(db, auskunft(), async (m) => void meldungen.push(m.meldung))();
    Object.assign(console, original);

    assert.deepEqual(await bestand(), davor, 'keine einzige Zeile verändert');
    assert.equal(zeilen.length, 1);
    assert.equal(zeilen[0]?.level, 'error');
    assert.equal(zeilen[0]?.grund, grund);
    assert.deepEqual(meldungen, [`Konto-Abgleich abgebrochen, nichts gelöscht (${grund})`]);

    // Ist die Störung vorbei, läuft der nächste Abgleich durch und alle sind noch da.
    stoerung = null;
    const e = await kontoAbgleich(db, auskunft());
    assert.equal(e.abbruch, null);
    assert.equal(e.geprueft, 4);
    assert.equal((await mitglieder(k)).length, 4);
  });
}

test('beginnt die Störung mitten im Lauf, bleibt auch die belegte Löschung liegen und kommt beim nächsten Mal', async () => {
  const k = await organisation('Eins GmbH', [
    [LENA, 'LEARNER'],
    [LIO, 'LEARNER'],
    [ZOE, 'LEARNER'],
  ]);
  // Gefragt wird nach Kennung sortiert: Ada, Lena, Lio, Zoe. Die Störung beginnt bei Lio.
  konten.set(LENA.sub, 'user.removed');
  const davor = await bestand();
  stoerung = 'fehler-500';
  gestoertAb = 3;
  const gestoert = await kontoAbgleich(db, auskunft());
  assert.deepEqual(gestoert.abbruch, { grund: 'unerwartete Antwort', status: 500 });
  assert.equal(gestoert.geloescht, 1, 'die Löschung war schon belegt');
  assert.equal(gestoert.beendet, 0);
  assert.deepEqual(await bestand(), davor);

  stoerung = null;
  assert.equal((await kontoAbgleich(db, auskunft())).beendet, 1);
  assert.deepEqual(await mitglieder(k), [ADA.sub, LIO.sub, ZOE.sub]);
});

test('auffällig viele belegte Löschungen auf einmal ändern nichts', async () => {
  await organisation('Eins GmbH', [
    [LENA, 'LEARNER'],
    [LIO, 'LEARNER'],
    [ZOE, 'LEARNER'],
  ]);
  for (const p of [LENA, LIO, ZOE]) konten.set(p.sub, 'user.removed');
  const davor = await bestand();
  const e = await kontoAbgleich(db, auskunft());
  assert.deepEqual(e.abbruch, { grund: 'auffällig viele' });
  assert.equal(e.geloescht, 3);
  assert.deepEqual(await bestand(), davor);
});

test('ein einzelnes Konto ohne Beleg hält die belegte Löschung eines anderen nicht auf', async () => {
  const k = await organisation('Eins GmbH', [
    [LENA, 'LEARNER'],
    [LIO, 'LEARNER'],
    [ZOE, 'LEARNER'],
  ]);
  konten.set(LENA.sub, 'user.removed');
  konten.delete(LIO.sub);
  const e = await kontoAbgleich(db, auskunft());
  assert.equal(e.abbruch, null);
  assert.equal(e.beendet, 1);
  assert.equal(e.ohneBeleg, 1);
  assert.deepEqual(await mitglieder(k), [ADA.sub, LIO.sub, ZOE.sub]);
});

// --- Tokens -------------------------------------------------------------------

test('das Token der Team-Quelle öffnet das Konto nicht; beide bleiben getrennt im Speicher', async () => {
  assert.equal(await diensttoken(), 'token-apps');
  assert.equal(await kontotoken(), 'token-konto');
  assert.equal(await diensttoken(), 'token-apps');

  const mitAppToken = kontoAuskunft({
    aussteller: KONTO,
    token: () => diensttoken(),
    fetchImpl: (a, init) => fetch(a, init),
  });
  await assert.rejects(mitAppToken(ADA.sub), { name: 'KontoUnklar', grund: 'Berechtigung', status: 401 });
});
