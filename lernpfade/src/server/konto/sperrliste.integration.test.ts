import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { verarbeiteKontoEreignis } from './konto-ereignis.ts';
import {
  abgelaufeneVermerkeLoeschen,
  sitzungGesperrt,
  sperreEintragen,
  VERMERK_BLEIBT_MS,
} from './sperrliste.ts';
import { vermerkLauf } from './vermerk-zeitplan.ts';

/**
 * E05B im Hub gegen echtes Postgres: Sperrvermerk eintragen, gegen den
 * Anmeldezeitpunkt prüfen, aufräumen, und die ganze Zustellung vom
 * signierten Ereignis bis zur beendeten Sitzung. Braucht `TEST_DATABASE_URL`
 * mit angewandten Migrationen; leert die Tabelle vor jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const ADA = '351234567890123456';
const BOB = '351234567890123457';
const zeit = (iso: string) => new Date(iso);
const ms = (iso: string) => Date.parse(iso);

before(async () => {
  await db.$connect();
});
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE session_revocations');
});
after(async () => {
  await db.$disconnect();
});

test('ohne Vermerk gilt jede Sitzung', async () => {
  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-01T00:00:00Z')), false);
});

test('Sitzungen vor dem Ereignis enden, spätere und die anderer Personen nicht', async () => {
  await sperreEintragen(db, ADA, zeit('2026-12-08T12:00:00.500Z'), zeit('2026-12-08T12:00:01Z'));

  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-08T11:00:00Z')), true);
  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-08T12:00:00.499Z')), true);
  // Neu angemeldet, auch wenn das Ereignis erst danach ankam.
  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-08T12:00:00.500Z')), false);
  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-08T12:00:00.800Z')), false);
  assert.equal(await sitzungGesperrt(db, BOB, ms('2026-12-08T11:00:00Z')), false);
});

test('der Vermerk rückt nur vor: spätere Ereignisse zählen, frühere und doppelte nicht', async () => {
  const jetzt = zeit('2026-12-08T13:00:00Z');
  await sperreEintragen(db, ADA, zeit('2026-12-08T12:00:00Z'), jetzt);
  await sperreEintragen(db, ADA, zeit('2026-12-08T12:30:00Z'), jetzt);
  // Vertauschte Reihenfolge: das ältere Ereignis kommt zuletzt an.
  await sperreEintragen(db, ADA, zeit('2026-12-08T11:00:00Z'), jetzt);
  await sperreEintragen(db, ADA, zeit('2026-12-08T12:30:00Z'), jetzt);

  const zeilen = await db.sessionRevocation.findMany();
  assert.equal(zeilen.length, 1);
  assert.equal(zeilen[0]?.notBefore.toISOString(), '2026-12-08T12:30:00.000Z');
  assert.equal(await sitzungGesperrt(db, ADA, ms('2026-12-08T12:15:00Z')), true);
});

test('gleichzeitige Ereignisse derselben Person: kein Fehler, der späteste bleibt', async () => {
  const zeitpunkte = Array.from({ length: 12 }, (_, i) => zeit(`2026-12-08T12:${String(10 + i)}:00Z`));
  await Promise.all([...zeitpunkte].reverse().map((vor) => sperreEintragen(db, ADA, vor)));
  const vermerk = await db.sessionRevocation.findUnique({ where: { sub: ADA } });
  assert.equal(vermerk?.notBefore.toISOString(), '2026-12-08T12:21:00.000Z');
});

test('Vermerke älter als 31 Tage fallen beim nächsten Eintragen weg, jüngere bleiben', async () => {
  const jetzt = zeit('2026-12-08T12:00:00Z');
  await sperreEintragen(db, ADA, new Date(jetzt.getTime() - VERMERK_BLEIBT_MS - 1000), jetzt);
  await sperreEintragen(db, BOB, new Date(jetzt.getTime() - VERMERK_BLEIBT_MS + 60_000), jetzt);
  await sperreEintragen(db, '351234567890123458', zeit('2026-12-08T11:00:00Z'), jetzt);

  const subs = (await db.sessionRevocation.findMany({ orderBy: { sub: 'asc' } })).map((z) => z.sub);
  assert.deepEqual(subs, [BOB, '351234567890123458']);
  assert.equal(VERMERK_BLEIBT_MS, 31 * 24 * 60 * 60 * 1000);
});

test('ohne neues Ereignis: der stündliche Lauf löscht einen 32 Tage alten Vermerk, ein 30 Tage alter bleibt', async () => {
  const jetzt = new Date('2026-12-09T12:00:00Z');
  const tage = (n: number) => new Date(jetzt.getTime() - n * 24 * 60 * 60 * 1000);
  // Direkt angelegt: Danach kommt kein Ereignis mehr, das beim Eintragen aufräumen könnte.
  await db.sessionRevocation.createMany({
    data: [
      { sub: ADA, notBefore: tage(32), updatedAt: tage(32) },
      { sub: BOB, notBefore: tage(30), updatedAt: tage(30) },
    ],
  });

  await vermerkLauf(db, () => jetzt)();
  const subs = (await db.sessionRevocation.findMany()).map((z) => z.sub);
  assert.deepEqual(subs, [BOB]);

  // Zweiter Lauf, wie von einer zweiten Instanz: nichts mehr zu tun, kein Fehler.
  assert.equal((await abgelaufeneVermerkeLoeschen(db, jetzt)).count, 0);
  // Am 32. Tag ist auch der zweite fällig.
  assert.equal((await abgelaufeneVermerkeLoeschen(db, new Date(jetzt.getTime() + 2 * 24 * 60 * 60 * 1000))).count, 1);
});

test('die Tabelle hält nur Person und Zeitpunkt', async () => {
  const spalten = await db.$queryRawUnsafe<{ column_name: string }[]>(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'session_revocations' ORDER BY ordinal_position",
  );
  assert.deepEqual(
    spalten.map((s) => s.column_name),
    ['sub', 'notBefore', 'updatedAt'],
  );
});

test('Strecke: signiertes Ereignis bis zur beendeten Sitzung', async () => {
  const schluessel = 'testschluessel-ereignisse-hub-0000';
  const jetzt = Date.now();
  const erstellt = new Date(jetzt - 1500).toISOString();
  const inhalt = JSON.stringify({
    aggregateID: ADA,
    aggregateType: 'user',
    event_type: 'user.locked',
    created_at: erstellt,
    event_payload: {},
  });
  const t = Math.floor(jetzt / 1000);
  const v1 = createHmac('sha256', schluessel).update(`${t}.${inhalt}`).digest('hex');

  const antwort = await verarbeiteKontoEreignis(
    { contentType: 'application/json; charset=utf-8', signatur: `t=${t},v1=${v1}`, inhalt },
    schluessel,
    {
      sperren: (sub, vor) => sperreEintragen(db, sub, vor),
      mitgliedschaftenBeenden: async () => assert.fail('Eine Sperre beendet keine Mitgliedschaft'),
    },
  );
  assert.deepEqual(antwort, { status: 200 });
  assert.equal(await sitzungGesperrt(db, ADA, jetzt - 60_000), true);
  assert.equal(await sitzungGesperrt(db, ADA, jetzt), false);
  assert.equal(await sitzungGesperrt(db, BOB, jetzt - 60_000), false);
});
