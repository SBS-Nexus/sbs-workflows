import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { SPERR_TEXT } from '../../domain/abrechnung/testphase.ts';
import { kontext, lageDerOrganisation, ladeEin, legeAn, loeseEin } from '../organisation/dienst.ts';
import { domainAngebote } from '../organisation/domains.ts';

/** E7.3 gegen echtes Postgres, mit verschobener Uhr statt Warten. */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const person = (n: number, extra: Partial<Person> = {}): Person => ({
  sub: `sub-${n}`,
  name: `Person ${n}`,
  email: `person${n}@firma.de`,
  emailBestaetigt: true,
  zweiFaktoren: false,
  ...extra,
});
const ADA = person(1, { name: 'Ada Admin', zweiFaktoren: true });
const TAG = 24 * 60 * 60 * 1000;
const angelegt = new Date('2026-12-01T10:00:00Z');
const ende = new Date('2026-12-31T10:00:00Z');
const danach = new Date(ende.getTime() + 60_000);

async function organisation(): Promise<string> {
  const a = await legeAn(db, ADA, 'Muster GmbH', angelegt);
  assert.equal(a.ok, true);
  return (a as { kuerzel: string }).kuerzel;
}

async function aktionen(kuerzel: string): Promise<string[]> {
  const e = await db.auditEntry.findMany({
    where: { organization: { slug: kuerzel } },
    orderBy: { createdAt: 'asc' },
    select: { action: true },
  });
  return e.map((x) => x.action);
}

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations, stripe_events CASCADE');
});
after(async () => db.$disconnect());

test('Neue Organisation: Testphase endet 30 Tage nach Anlage', async () => {
  const kuerzel = await organisation();
  const org = await db.organization.findUniqueOrThrow({ where: { slug: kuerzel } });
  assert.equal(org.status, 'TRIAL');
  assert.equal(org.trialEndsAt?.toISOString(), ende.toISOString());

  const k = (await kontext(db, ADA.sub, kuerzel, new Date(ende.getTime() - 7 * TAG)))!;
  assert.equal(k.gesperrt, false);
  assert.equal(k.sperrgrund, null);
  const lage = await lageDerOrganisation(db, k, new Date(ende.getTime() - 7 * TAG));
  assert.deepEqual(lage, { art: 'testphase', endetAm: ende, restTage: 7, bald: true });
});

test('Nach dem Ende: gesperrt, genau einmal protokolliert, nichts gelöscht', async () => {
  const kuerzel = await organisation();
  const kVorher = (await kontext(db, ADA.sub, kuerzel, angelegt))!;
  const einladung = await ladeEin(db, kVorher, ADA, { rolle: 'LEARNER', maxNutzungen: 5 }, angelegt);
  assert.equal(einladung.ok, true);
  const token = (einladung as { token: string }).token;
  // Vor dem Ende tritt jemand bei.
  assert.deepEqual(await loeseEin(db, person(2), token, angelegt), { ok: true, kuerzel });

  // Ein noch gültiger Link (einen Tag vor dem Ende erstellt) funktioniert ab dem Ende nicht mehr –
  // auch bevor jemand die Seite der Organisation öffnet.
  const kurzVorher = new Date(ende.getTime() - TAG);
  const spaet = await ladeEin(db, (await kontext(db, ADA.sub, kuerzel, kurzVorher))!, ADA, { rolle: 'LEARNER' }, kurzVorher);
  assert.equal(spaet.ok, true);
  assert.deepEqual(await loeseEin(db, person(3), (spaet as { token: string }).token, danach), {
    ok: false,
    grund: 'gesperrt',
  });

  const k = (await kontext(db, ADA.sub, kuerzel, danach))!;
  assert.equal(k.gesperrt, true);
  assert.equal(k.sperrgrund, 'testphase');
  await kontext(db, ADA.sub, kuerzel, new Date(danach.getTime() + TAG));
  const org = await db.organization.findUniqueOrThrow({ where: { slug: kuerzel } });
  assert.equal(org.status, 'SUSPENDED');
  assert.deepEqual((await aktionen(kuerzel)).filter((a) => a === 'trial.ended'), ['trial.ended'], 'nur einmal');
  const eintrag = await db.auditEntry.findFirstOrThrow({ where: { organizationId: org.id, action: 'trial.ended' } });
  assert.equal(eintrag.actorName, 'Abrechnung');
  assert.match(eintrag.summary, /^Die Testphase ist am 31\. Dezember 2026 beendet\./);

  assert.deepEqual(await ladeEin(db, k, ADA, { rolle: 'LEARNER' }, danach), {
    ok: false,
    meldung: SPERR_TEXT.testphase,
  });
  assert.equal(await db.membership.count({ where: { organizationId: org.id } }), 2, 'Mitglieder bleiben');
  assert.deepEqual(await lageDerOrganisation(db, k, danach), { art: 'testphase-beendet', endeteAm: ende });
});

test('Beitritt per Domain wird nach dem Ende nicht mehr angeboten', async () => {
  const kuerzel = await organisation();
  const org = await db.organization.findUniqueOrThrow({ where: { slug: kuerzel } });
  await db.organizationDomain.create({
    data: {
      organizationId: org.id,
      domain: 'firma.de',
      token: 'lernpfade-verifizierung=testwert-ohne-bedeutung',
      verifiedAt: angelegt,
      joinEnabled: true,
      createdBySub: ADA.sub,
    },
  });
  const lernend = person(5);
  assert.equal((await domainAngebote(db, lernend, angelegt)).length, 1);
  assert.equal((await domainAngebote(db, lernend, danach)).length, 0);
});

test('Mit Abo wieder offen; beendetes Abo nennt das Abo als Grund', async () => {
  const kuerzel = await organisation();
  const org = await db.organization.findUniqueOrThrow({ where: { slug: kuerzel } });
  await kontext(db, ADA.sub, kuerzel, danach);
  // Was der Webhook beim Abschluss eines Abos setzt (abos.ts, spiegeleAbo).
  await db.billingSubscription.create({
    data: {
      organizationId: org.id,
      stripeSubscriptionId: 'sub_testphase',
      status: 'active',
      interval: 'month',
      quantity: 5,
      testMode: true,
    },
  });
  await db.organization.update({ where: { id: org.id }, data: { status: 'ACTIVE', seats: 5 } });
  const offen = (await kontext(db, ADA.sub, kuerzel, danach))!;
  assert.equal(offen.gesperrt, false);
  assert.deepEqual(await lageDerOrganisation(db, offen, danach), { art: 'abo' });
  assert.equal((await ladeEin(db, offen, ADA, { rolle: 'LEARNER' }, danach)).ok, true);

  await db.organization.update({ where: { id: org.id }, data: { status: 'SUSPENDED' } });
  const zu = (await kontext(db, ADA.sub, kuerzel, danach))!;
  assert.equal(zu.sperrgrund, 'abo');
  assert.deepEqual(await lageDerOrganisation(db, zu, danach), { art: 'abo-beendet' });
  assert.deepEqual(await ladeEin(db, zu, ADA, { rolle: 'LEARNER' }, danach), { ok: false, meldung: SPERR_TEXT.abo });
});
