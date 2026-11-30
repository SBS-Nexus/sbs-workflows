import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { kontext, ladeEin, legeAn, loeseEin, OrganisationsFehler, type OrgKontext } from '../organisation/dienst.ts';
import { aboUebersicht, oeffnePortal, starteBestellung, verarbeiteEreignis } from './abos.ts';
import { EreignisUngueltig, type AboStand, type Ereignis, type Zahlungsdienst } from './zahlungsdienst.ts';

/** E7.2 gegen echtes Postgres, mit nachgebautem Zahlungsdienst. */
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

async function organisation(): Promise<OrgKontext> {
  const a = await legeAn(db, ADA, 'Muster GmbH');
  assert.equal(a.ok, true);
  return (await kontext(db, ADA.sub, (a as { kuerzel: string }).kuerzel))!;
}

/** Zahlungsdienst-Attrappe: Abos im Speicher, Ereignisse als JSON mit Signatur „gültig“. */
function attrappe() {
  const abos = new Map<string, AboStand>();
  const aufrufe: string[] = [];
  let kunden = 0;
  const dienst: Zahlungsdienst = {
    testmodus: true,
    preisId: async (s) => (s.startsWith('lernpfade_team_') ? `price_${s}` : null),
    kunde: async (d) => {
      aufrufe.push(`kunde:${d.firma}:${d.ustId ?? '-'}`);
      return d.kundeId ?? `cus_${++kunden}`;
    },
    checkout: async (d) => {
      aufrufe.push(`checkout:${d.preisId}:${d.plaetze}:${d.steuersatzId ?? '-'}`);
      return `https://kasse.example/${d.kundeId}`;
    },
    portal: async (d) => `https://portal.example/${d.kundeId}`,
    abo: async (id) => {
      const a = abos.get(id);
      if (!a) throw new Error('unbekanntes Abo');
      return a;
    },
    ereignis: (rohtext, signatur): Ereignis => {
      if (signatur !== 'gültig') throw new EreignisUngueltig();
      return JSON.parse(rohtext) as Ereignis;
    },
  };
  const ereignis = (id: string, typ: string, objekt: Ereignis['objekt']) =>
    verarbeiteEreignis(db, dienst, JSON.stringify({ id, typ, objekt }), 'gültig');
  return { dienst, abos, aufrufe, ereignis };
}

const ADRESSEN = { erfolg: 'https://hub.example/ok', abbruch: 'https://hub.example/ab' };
const BESTELLUNG = { zahlweise: 'jaehrlich', plaetze: '5', firma: 'Muster GmbH', ustId: 'DE123456789', alsUnternehmen: 'on' };

async function aktionen(k: OrgKontext): Promise<string[]> {
  const e = await db.auditEntry.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } });
  return e.map((x) => x.action);
}

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations, stripe_events CASCADE');
});
after(async () => db.$disconnect());

test('Bestellung: geprüft, Kunde angelegt, Checkout mit Preis, Plätzen und Steuersatz', async () => {
  const k = await organisation();
  const { dienst, aufrufe } = attrappe();
  const r = await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, 'txr_19');
  assert.deepEqual(r, { ok: true, adresse: 'https://kasse.example/cus_1' });
  assert.deepEqual(aufrufe, ['kunde:Muster GmbH:DE123456789', 'checkout:price_lernpfade_team_jaehrlich:5:txr_19']);
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.stripeCustomerId, 'cus_1');
  assert.equal(org.status, 'TRIAL', 'erst der Webhook ändert den Status');
  assert.deepEqual(await aktionen(k), ['organization.created', 'billing.checkout_started']);

  const falsch = await starteBestellung(db, k, ADA, { ...BESTELLUNG, alsUnternehmen: undefined }, dienst, ADRESSEN, null);
  assert.equal(falsch.ok, false);
});

test('Nur Admins mit zweitem Faktor bestellen und öffnen das Portal', async () => {
  const k = await organisation();
  const { dienst } = attrappe();
  const lehrkraft = person(2, { zweiFaktoren: true });
  const e = await ladeEin(db, k, ADA, { rolle: 'TEACHER' });
  await loeseEin(db, lehrkraft, (e as { token: string }).token);
  const kL = (await kontext(db, lehrkraft.sub, k.kuerzel))!;
  await assert.rejects(starteBestellung(db, kL, lehrkraft, BESTELLUNG, dienst, ADRESSEN, null), (f: unknown) => (f as OrganisationsFehler).code === 'verboten');
  await assert.rejects(aboUebersicht(db, k, { ...ADA, zweiFaktoren: false }), (f: unknown) => (f as OrganisationsFehler).code === 'zweiter-faktor');
  assert.deepEqual(await oeffnePortal(db, k, ADA, dienst, 'https://hub.example'), {
    ok: false,
    meldung: 'Für diese Organisation gibt es noch kein Abo.',
  });
});

test('Webhooks: Abo aktiv, Plätze folgen der Menge, Kündigung, Ende – genau einmal und im Protokoll', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, null);
  const ende = new Date('2027-12-01T00:00:00Z');
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'active', intervall: 'year', plaetze: 5, laufzeitEnde: ende, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true });

  assert.deepEqual(await ereignis('evt_1', 'checkout.session.completed', { subscription: 'sub_1', customer: 'cus_1' }), { status: 200, ergebnis: 'verarbeitet' });
  assert.deepEqual(await ereignis('evt_1', 'checkout.session.completed', { subscription: 'sub_1', customer: 'cus_1' }), { status: 200, ergebnis: 'doppelt' });
  let org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'ACTIVE');
  assert.equal(org.seats, 5);
  const u = await aboUebersicht(db, k, ADA);
  assert.deepEqual(u, { status: 'active', statusText: 'aktiv', zahlweise: 'jährlich', plaetze: 5, laufzeitEnde: ende, kuendigungZumEnde: false, testmodus: true });

  // Plätze im Portal erhöht.
  abos.set('sub_1', { ...abos.get('sub_1')!, plaetze: 8 });
  await ereignis('evt_2', 'customer.subscription.updated', { id: 'sub_1' });
  org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.seats, 8);

  // Kündigung zum Ende, dann zurückgenommen, dann wirklich beendet.
  abos.set('sub_1', { ...abos.get('sub_1')!, kuendigungZumEnde: true });
  await ereignis('evt_3', 'customer.subscription.updated', { id: 'sub_1' });
  abos.set('sub_1', { ...abos.get('sub_1')!, kuendigungZumEnde: false });
  await ereignis('evt_4', 'customer.subscription.updated', { id: 'sub_1' });
  abos.set('sub_1', { ...abos.get('sub_1')!, status: 'canceled' });
  await ereignis('evt_5', 'customer.subscription.deleted', { id: 'sub_1' });
  org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'SUSPENDED', 'nur lesen, nichts gelöscht');
  assert.equal(org.seats, 8, 'Plätze bleiben stehen');
  assert.equal(await db.membership.count({ where: { organizationId: k.organisationId } }), 1);

  assert.deepEqual((await aktionen(k)).slice(1), [
    'billing.checkout_started',
    'billing.subscription_started',
    'billing.seats_changed',
    'billing.cancel_scheduled',
    'billing.cancel_revoked',
    'billing.subscription_ended',
  ]);
  const satz = await db.auditEntry.findFirstOrThrow({ where: { organizationId: k.organisationId, action: 'billing.cancel_scheduled' } });
  assert.equal(satz.summary, 'Das Abo ist gekündigt und endet am 1. Dezember 2027.');
  assert.equal(satz.actorName, 'Abrechnung');
});

test('SEPA: erst „wird abgeschlossen“, dann aktiv – Plätze und Protokoll erst mit der Zahlung', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, null);
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'incomplete', intervall: 'month', plaetze: 6, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true });
  await ereignis('evt_1', 'customer.subscription.created', { id: 'sub_1' });
  let org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'TRIAL', 'unbezahlt bleibt die Testphase');
  assert.equal(org.seats, 10, 'Plätze noch nicht aus dem Abo');
  assert.equal((await aboUebersicht(db, k, ADA))?.statusText, 'wird abgeschlossen');

  abos.set('sub_1', { ...abos.get('sub_1')!, status: 'active' });
  await ereignis('evt_2', 'customer.subscription.updated', { id: 'sub_1' });
  org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'ACTIVE');
  assert.equal(org.seats, 6);
  assert.deepEqual((await aktionen(k)).slice(1), ['billing.checkout_started', 'billing.subscription_started']);
});

test('Webhooks: ungültige Signatur 400, unbekannter Typ ignoriert, fremdes Abo folgenlos, Fehler 500 und erneut zustellbar', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  assert.deepEqual(await verarbeiteEreignis(db, dienst, '{}', 'falsch'), { status: 400, ergebnis: 'ungueltig' });
  assert.deepEqual(await ereignis('evt_x', 'customer.created', { id: 'cus_9' }), { status: 200, ergebnis: 'ignoriert' });

  abos.set('sub_fremd', { id: 'sub_fremd', kundeId: 'cus_fremd', status: 'active', intervall: 'month', plaetze: 3, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: null, testmodus: true });
  assert.equal((await ereignis('evt_f', 'customer.subscription.created', { id: 'sub_fremd' })).status, 200);
  assert.equal(await db.billingSubscription.count(), 0);

  // Abo beim Anbieter noch nicht lesbar: 500, Ereignis bleibt offen; beim zweiten Versuch klappt es.
  assert.deepEqual(await ereignis('evt_spaet', 'customer.subscription.created', { id: 'sub_spaet' }), { status: 500, ergebnis: 'fehler' });
  abos.set('sub_spaet', { id: 'sub_spaet', kundeId: 'cus_1', status: 'active', intervall: 'month', plaetze: 4, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true });
  assert.deepEqual(await ereignis('evt_spaet', 'customer.subscription.created', { id: 'sub_spaet' }), { status: 200, ergebnis: 'verarbeitet' });
  assert.equal((await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } })).seats, 4);
});

test('Bestellung bei laufendem Abo abgewiesen; Portal danach erreichbar; Zahlung fehlgeschlagen im Protokoll', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, null);
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'past_due', intervall: 'month', plaetze: 5, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true });
  await ereignis('evt_1', 'customer.subscription.created', { id: 'sub_1' });
  await ereignis('evt_2', 'invoice.payment_failed', { id: 'in_1', customer: 'cus_1' });
  assert.equal((await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } })).status, 'ACTIVE', 'in der Mahnfrist aktiv');
  const zweite = await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, null);
  assert.equal(zweite.ok, false);
  assert.match((zweite as { meldung: string }).meldung, /schon ein Abo/);
  assert.deepEqual(await oeffnePortal(db, k, ADA, dienst, 'https://hub.example'), { ok: true, adresse: 'https://portal.example/cus_1' });
  const a = await aktionen(k);
  assert.ok(a.includes('billing.payment_overdue'));
  assert.ok(a.includes('billing.payment_failed'));
});
