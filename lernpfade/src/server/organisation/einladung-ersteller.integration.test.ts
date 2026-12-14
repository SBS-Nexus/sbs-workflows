import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person, Rolle } from '../../domain/organisation/regeln.ts';
import {
  aendereRolle,
  beendeMitgliedschaften,
  einladungVorschau,
  entferne,
  hashToken,
  kontext,
  ladeEin,
  legeAn,
  loeseEin,
  OrganisationsFehler,
  uebersicht,
  verlasse,
  type OrgKontext,
} from './dienst.ts';

/**
 * Offene Einladungen enden mit ihrem Ersteller, gegen echtes Postgres: Wer
 * geht, entfernt wird, sein Konto löscht oder herabgestuft wird, hinterlässt
 * keinen Link, über den er oder andere noch beitreten. Braucht
 * `TEST_DATABASE_URL` mit angewandten Migrationen; leert die Tabellen vor
 * jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const person = (n: number, name: string, zweiFaktoren = false): Person => ({
  sub: `sub-${n}`,
  name,
  email: `person${n}@firma.example`,
  emailBestaetigt: true,
  zweiFaktoren,
});
const ADA = person(1, 'Ada Admin', true);
const BEA = person(2, 'Bea Zweitadmin', true);
const LIO = person(3, 'Lio Neu');

const WIDERRUFEN = { ok: false, grund: 'widerrufen' } as const;
const verboten = (f: unknown) => f instanceof OrganisationsFehler && f.code === 'verboten';

async function link(k: OrgKontext, p: Person, rolle: Rolle, maxNutzungen = 5, email?: string): Promise<string> {
  const e = await ladeEin(db, k, p, { rolle, maxNutzungen, email });
  assert.equal(e.ok, true, JSON.stringify(e));
  return (e as { token: string }).token;
}

/** Eine Organisation von Ada, in der Bea die Rolle `rolle` hat; mit den Kontexten beider. */
async function zuZweit(rolle: Rolle = 'ADMIN', name = 'Muster GmbH') {
  const a = await legeAn(db, ADA, name);
  const kuerzel = (a as { kuerzel: string }).kuerzel;
  const k = (await kontext(db, ADA.sub, kuerzel))!;
  assert.equal((await loeseEin(db, BEA, await link(k, ADA, rolle, 1))).ok, true);
  const beas = (await kontext(db, BEA.sub, kuerzel))!;
  const { id } = await db.membership.findFirstOrThrow({ where: { sub: BEA.sub, organizationId: k.organisationId } });
  return { k, beas, beasId: id };
}

const gespeichert = (token: string) => db.invitation.findUniqueOrThrow({ where: { tokenHash: hashToken(token) } });
const saetze = async (action: string) =>
  (await db.auditEntry.findMany({ where: { action }, orderBy: { createdAt: 'asc' } })).map((e) => e.summary);

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
});
after(async () => db.$disconnect());

test('entfernt: alle offenen Links der Person enden, die der anderen gelten weiter', async () => {
  const { k, beas, beasId } = await zuZweit();
  const alsAdmin = await link(beas, BEA, 'ADMIN');
  const alsLernend = await link(beas, BEA, 'LEARNER');
  const gebunden = await link(beas, BEA, 'LEARNER', 1, LIO.email!);
  const vonAda = await link(k, ADA, 'LEARNER');
  assert.equal((await einladungVorschau(db, alsAdmin))!.ende, null);

  assert.deepEqual(await entferne(db, k, ADA, beasId), { ok: true });

  for (const token of [alsAdmin, alsLernend, gebunden]) {
    for (const p of [BEA, LIO]) assert.deepEqual(await loeseEin(db, p, token), WIDERRUFEN);
    assert.equal((await einladungVorschau(db, token))!.ende, 'widerrufen');
    assert.ok((await gespeichert(token)).revokedAt, 'als zurückgezogen gespeichert');
  }
  assert.equal(await db.membership.count({ where: { organizationId: k.organisationId } }), 1);
  assert.equal((await uebersicht(db, k, ADA)).einladungen.length, 1);
  assert.equal((await loeseEin(db, LIO, vonAda)).ok, true);
  assert.deepEqual(await saetze('membership.removed'), [
    'Ada Admin hat Bea Zweitadmin aus der Organisation entfernt. Damit enden 3 offene Einladungen dieser Person.',
  ]);
});

test('ausgetreten: der Link endet, und das Prüfprotokoll nennt es im selben Eintrag', async () => {
  const { k, beas } = await zuZweit();
  const token = await link(beas, BEA, 'ADMIN');
  assert.deepEqual(await verlasse(db, BEA, k.kuerzel), { ok: true });
  assert.deepEqual(await loeseEin(db, BEA, token), WIDERRUFEN);
  assert.deepEqual(await saetze('membership.left'), [
    'Bea Zweitadmin hat die Organisation verlassen. Damit endet eine offene Einladung dieser Person.',
  ]);
});

test('Konto gelöscht: der Link endet; der Eintrag nennt weiter keinen Namen', async () => {
  const { beas } = await zuZweit();
  const token = await link(beas, BEA, 'LEARNER');
  assert.deepEqual(await beendeMitgliedschaften(db, BEA.sub), { beendet: 1, ohneAdmin: [], fehler: [] });
  assert.deepEqual(await loeseEin(db, LIO, token), WIDERRUFEN);
  assert.ok((await gespeichert(token)).revokedAt);
  assert.deepEqual(await saetze('membership.account-deleted'), [
    'Das Lernpfade-Konto eines Mitglieds (Admin) wurde gelöscht. Die Mitgliedschaft ist beendet. Damit endet eine offene Einladung dieser Person.',
  ]);
});

test('herabgestuft: es enden die Links, die die neue Rolle nicht mehr erstellen dürfte', async () => {
  const { k, beas, beasId } = await zuZweit();
  const alsAdmin = await link(beas, BEA, 'ADMIN');
  const alsLehrkraft = await link(beas, BEA, 'TEACHER');
  const alsLernend = await link(beas, BEA, 'LEARNER');

  assert.deepEqual(await aendereRolle(db, k, ADA, beasId, 'TEACHER'), { ok: true });
  assert.deepEqual(await loeseEin(db, LIO, alsAdmin), WIDERRUFEN);
  assert.deepEqual(await loeseEin(db, LIO, alsLehrkraft), WIDERRUFEN);
  assert.equal((await einladungVorschau(db, alsLernend))!.ende, null);
  assert.equal((await loeseEin(db, LIO, alsLernend)).ok, true);

  assert.deepEqual(await aendereRolle(db, k, ADA, beasId, 'LEARNER'), { ok: true });
  assert.deepEqual(await loeseEin(db, person(4, 'Mia Neu'), alsLernend), WIDERRUFEN);
  assert.deepEqual(await saetze('membership.role-changed'), [
    'Ada Admin hat Bea Zweitadmin von Admin zu Lehrkraft gemacht. Damit enden 2 offene Einladungen dieser Person.',
    'Ada Admin hat Bea Zweitadmin von Lehrkraft zu Lernend gemacht. Damit endet eine offene Einladung dieser Person.',
  ]);
});

test('befördert: nichts endet, und ein beendeter Link lebt nicht wieder auf', async () => {
  const { k, beas, beasId } = await zuZweit('TEACHER');
  const token = await link(beas, BEA, 'LEARNER');
  assert.deepEqual(await aendereRolle(db, k, ADA, beasId, 'ADMIN'), { ok: true });
  assert.equal((await einladungVorschau(db, token))!.ende, null);
  assert.deepEqual(await saetze('membership.role-changed'), ['Ada Admin hat Bea Zweitadmin von Lehrkraft zu Admin gemacht.']);

  assert.deepEqual(await aendereRolle(db, k, ADA, beasId, 'LEARNER'), { ok: true });
  assert.deepEqual(await aendereRolle(db, k, ADA, beasId, 'ADMIN'), { ok: true });
  assert.deepEqual(await loeseEin(db, LIO, token), WIDERRUFEN);
});

test('nur diese Organisation; erledigte Einladungen bleiben unverändert und zählen nicht', async () => {
  const { k, beas, beasId } = await zuZweit();
  const andere = await zuZweit('ADMIN', 'Andere AG');
  const dort = await link(andere.beas, BEA, 'LEARNER');

  const abgelaufen = await link(beas, BEA, 'LEARNER');
  await db.invitation.update({ where: { tokenHash: hashToken(abgelaufen) }, data: { expiresAt: new Date(Date.now() - 1000) } });
  const aufgebraucht = await link(beas, BEA, 'LEARNER', 1);
  assert.equal((await loeseEin(db, LIO, aufgebraucht)).ok, true);
  const frueher = new Date('2026-12-01T12:00:00Z');
  const zurueckgezogen = await link(beas, BEA, 'LEARNER');
  await db.invitation.update({ where: { tokenHash: hashToken(zurueckgezogen) }, data: { revokedAt: frueher } });

  assert.deepEqual(await entferne(db, k, ADA, beasId), { ok: true });

  assert.equal((await gespeichert(abgelaufen)).revokedAt, null);
  assert.equal((await gespeichert(aufgebraucht)).revokedAt, null);
  assert.deepEqual((await gespeichert(zurueckgezogen)).revokedAt, frueher);
  assert.deepEqual(await saetze('membership.removed'), ['Ada Admin hat Bea Zweitadmin aus der Organisation entfernt.']);
  assert.equal((await loeseEin(db, LIO, dort)).ok, true, 'in der anderen Organisation ist Bea weiter Admin');
});

test('auch ohne Vermerk gilt ein Link nicht, sobald sein Ersteller fehlt oder zu wenig darf', async () => {
  const { k, beas, beasId } = await zuZweit();
  const alsAdmin = await link(beas, BEA, 'ADMIN');
  const alsLernend = await link(beas, BEA, 'LEARNER');

  // Direkt in der Datenbank geändert, am Dienst vorbei: `revokedAt` bleibt leer.
  await db.membership.update({ where: { id: beasId }, data: { role: 'TEACHER' } });
  assert.deepEqual(await loeseEin(db, LIO, alsAdmin), WIDERRUFEN);
  assert.equal((await einladungVorschau(db, alsAdmin))!.ende, 'widerrufen');
  assert.equal((await einladungVorschau(db, alsLernend))!.ende, null);
  assert.deepEqual((await uebersicht(db, k, ADA)).einladungen.map((e) => e.rolle), ['LEARNER']);

  await db.membership.delete({ where: { id: beasId } });
  assert.deepEqual(await loeseEin(db, BEA, alsLernend), WIDERRUFEN);
  assert.equal((await einladungVorschau(db, alsLernend))!.ende, 'widerrufen');
  assert.equal((await uebersicht(db, k, ADA)).einladungen.length, 0);
  assert.equal(await db.membership.count(), 1);
});

test('gleichzeitig entfernt und eingeladen: Danach gibt es keinen offenen Link der Person', async () => {
  const { k, beas, beasId } = await zuZweit();
  // Die Seite war schon geladen, als Bea entfernt wurde: Der Kontext ist veraltet.
  assert.deepEqual(await entferne(db, k, ADA, beasId), { ok: true });
  const vorher = await db.auditEntry.count();
  await assert.rejects(ladeEin(db, beas, BEA, { rolle: 'ADMIN' }), verboten);
  assert.equal(await db.invitation.count({ where: { createdBySub: BEA.sub } }), 0);
  assert.equal(await db.auditEntry.count(), vorher, 'kein Eintrag über eine Einladung, die es nicht gibt');

  for (let runde = 0; runde < 10; runde += 1) {
    const r = await zuZweit('ADMIN', `Runde ${runde}`);
    const einladen = Array.from({ length: 4 }, () => ladeEin(db, r.beas, BEA, { rolle: 'ADMIN' }));
    const [entfernt, ...rest] = await Promise.allSettled([entferne(db, r.k, ADA, r.beasId), ...einladen]);
    assert.equal(entfernt.status, 'fulfilled');
    for (const e of rest) if (e.status === 'rejected') assert.ok(verboten(e.reason), String(e.reason));
    assert.equal(
      await db.invitation.count({ where: { organizationId: r.k.organisationId, createdBySub: BEA.sub, revokedAt: null } }),
      0,
    );
  }
});
