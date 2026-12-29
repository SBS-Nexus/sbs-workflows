import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import {
  abgelaufeneProtokolleintraegeLoeschen,
  PROTOKOLL_BLEIBT_TAGE,
  protokollGrenze,
  protokollLauf,
} from './protokollfrist.ts';

/**
 * Frist des Prüfprotokolls gegen echtes Postgres: Nach 365 Tagen fällt ein
 * Eintrag weg, in jeder Organisation, und sonst nichts. Braucht
 * `TEST_DATABASE_URL` mit angewandten Migrationen; leert die Tabellen vor
 * jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const TAG_MS = 24 * 60 * 60 * 1000;
const JETZT = new Date('2027-12-10T12:00:00Z');
const vor = (ms: number) => new Date(JETZT.getTime() - ms);

let zeilen: string[] = [];
const original = { info: console.info, error: console.error };

before(async () => {
  await db.$connect();
});
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations, audit_entries CASCADE');
  zeilen = [];
  const merken = (zeile: unknown) => {
    if (typeof zeile === 'string' && zeile.startsWith('{')) zeilen.push(zeile);
  };
  console.info = merken;
  console.error = merken;
});
after(async () => {
  Object.assign(console, original);
  await db.$disconnect();
});

async function organisation(kuerzel: string) {
  const org = await db.organization.create({
    data: { slug: kuerzel, name: `Firma ${kuerzel}`, createdBySub: `sub-${kuerzel}` },
  });
  await db.membership.create({
    data: { organizationId: org.id, sub: `sub-${kuerzel}`, displayName: 'Ada', role: 'ADMIN' },
  });
  return org.id;
}

async function eintrag(organizationId: string, satz: string, createdAt: Date) {
  await db.auditEntry.create({
    data: {
      organizationId,
      actorSub: 'sub-x',
      actorName: 'Ada',
      action: 'test.eintrag',
      targetType: 'organization',
      summary: satz,
      createdAt,
    },
  });
}

const saetze = async () =>
  (await db.auditEntry.findMany({ orderBy: { summary: 'asc' }, select: { summary: true } })).map(
    (e) => e.summary,
  );

test('die Frist ist 365 Tage, so wie sie in Datenschutzhinweisen, AVV und Organisationsseite steht', () => {
  assert.equal(PROTOKOLL_BLEIBT_TAGE, 365);
  assert.deepEqual(protokollGrenze(JETZT), new Date('2026-12-10T12:00:00Z'));
});

test('abgelaufene Einträge fallen in jeder Organisation weg, jüngere und alles andere bleiben', async () => {
  const a = await organisation('alpha');
  const b = await organisation('beta');
  const grenze = protokollGrenze(JETZT);

  await eintrag(a, 'a-366-tage', vor(366 * TAG_MS));
  await eintrag(a, 'a-1ms-zu-alt', new Date(grenze.getTime() - 1));
  await eintrag(a, 'a-genau-an-der-grenze', grenze);
  await eintrag(a, 'a-364-tage', vor(364 * TAG_MS));
  await eintrag(b, 'b-drei-jahre', vor(3 * 365 * TAG_MS));
  await eintrag(b, 'b-heute', JETZT);

  const { count } = await abgelaufeneProtokolleintraegeLoeschen(db, JETZT);

  assert.equal(count, 3);
  assert.deepEqual(await saetze(), ['a-364-tage', 'a-genau-an-der-grenze', 'b-heute']);
  assert.equal(await db.organization.count(), 2, 'Organisationen bleiben');
  assert.equal(await db.membership.count(), 2, 'Mitgliedschaften bleiben');
});

test('der Lauf löscht, protokolliert die Anzahl ohne Organisation und Person, und ist wiederholbar', async () => {
  const a = await organisation('alpha');
  await eintrag(a, 'alt', vor(400 * TAG_MS));
  await eintrag(a, 'neu', vor(10 * TAG_MS));

  const lauf = protokollLauf(db, () => JETZT);
  await lauf();
  await lauf();

  assert.deepEqual(await saetze(), ['neu']);
  const meldungen = zeilen.map((z) => JSON.parse(z));
  assert.deepEqual(
    meldungen.map((m) => [m.level, m.message, m.anzahl]),
    [
      ['info', 'Abgelaufene Einträge im Prüfprotokoll gelöscht', 1],
      ['info', 'Abgelaufene Einträge im Prüfprotokoll gelöscht', 0],
    ],
  );
  for (const m of meldungen) {
    assert.deepEqual(Object.keys(m).sort(), ['anzahl', 'bereich', 'level', 'message']);
  }
});
