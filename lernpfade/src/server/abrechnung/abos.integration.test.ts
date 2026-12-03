import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { kontext, ladeEin, legeAn, loeseEin, OrganisationsFehler, type OrgKontext } from '../organisation/dienst.ts';
import { aboUebersicht, oeffnePortal, starteBestellung, verarbeiteEreignis, type Steuerumgebung } from './abos.ts';
import type { UstPruefErgebnis } from './vies.ts';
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
      aufrufe.push(`kunde:${d.rechnung.firma}:${d.rechnung.land}:${d.rechnung.ustId ?? '-'}:${d.rechnung.steuerfall}`);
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
const BESTELLUNG = {
  zahlweise: 'jaehrlich',
  plaetze: '5',
  firma: 'Muster GmbH',
  strasse: 'Hauptstraße 1',
  plz: '69469',
  ort: 'Weinheim',
  land: 'DE',
  ustId: 'DE123456789',
  alsUnternehmen: 'on',
};
const IN_AT = { ...BESTELLUNG, firma: 'Beispiel GmbH', strasse: 'Ring 5', plz: '1010', ort: 'Wien', land: 'AT', ustId: 'ATU12345678' };

/** VIES-Attrappe: liefert das vorgegebene Ergebnis und merkt sich die Anfragen. */
function steuer(ergebnis: UstPruefErgebnis = { status: 'gueltig', kennung: 'WAPI1' }, steuersatzId: string | null = 'txr_19') {
  const geprueft: string[] = [];
  const umgebung: Steuerumgebung = {
    steuersatzId,
    ustPruefung: { pruefe: async (ustId) => (geprueft.push(ustId), ergebnis) },
  };
  return { umgebung, geprueft };
}
const STEUER = steuer().umgebung;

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
  const r = await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, STEUER);
  assert.deepEqual(r, { ok: true, adresse: 'https://kasse.example/cus_1' });
  assert.deepEqual(aufrufe, ['kunde:Muster GmbH:DE:DE123456789:inland', 'checkout:price_lernpfade_team_jaehrlich:5:txr_19']);
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.stripeCustomerId, 'cus_1');
  assert.equal(org.status, 'TRIAL', 'erst der Webhook ändert den Status');
  assert.deepEqual(await aktionen(k), ['organization.created', 'billing.checkout_started']);

  const falsch = await starteBestellung(db, k, ADA, { ...BESTELLUNG, alsUnternehmen: undefined }, dienst, ADRESSEN, STEUER);
  assert.equal(falsch.ok, false);
});

test('E7.4a: EU-Firma mit gültiger USt-IdNr. – VIES-Nachweis, Protokoll, Checkout ohne Steuersatz', async () => {
  const k = await organisation();
  const { dienst, aufrufe } = attrappe();
  const { umgebung, geprueft } = steuer({ status: 'gueltig', kennung: 'WAPIAAAAZ1' });
  const r = await starteBestellung(db, k, ADA, IN_AT, dienst, ADRESSEN, umgebung);
  assert.equal(r.ok, true);
  assert.deepEqual(geprueft, ['ATU12345678']);
  assert.deepEqual(aufrufe, ['kunde:Beispiel GmbH:AT:ATU12345678:reverse_charge', 'checkout:price_lernpfade_team_jaehrlich:5:-']);
  const nachweis = await db.vatCheck.findMany({ where: { organizationId: k.organisationId } });
  assert.equal(nachweis.length, 1);
  assert.equal(nachweis[0]?.vatId, 'ATU12345678');
  assert.equal(nachweis[0]?.valid, true);
  assert.equal(nachweis[0]?.requestIdentifier, 'WAPIAAAAZ1');
  const saetze = (await db.auditEntry.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } })).map((e) => e.summary);
  assert.ok(saetze.includes('Die USt-IdNr. ATU12345678 ist laut VIES gültig (Abfrage WAPIAAAAZ1).'), saetze.join(' | '));
  assert.ok(saetze.some((s) => s.includes('ohne Umsatzsteuer (Reverse Charge)')));
  assert.deepEqual(await aktionen(k), ['organization.created', 'billing.vat_checked', 'billing.checkout_started']);
});

test('E7.4a: ungültig laut VIES oder VIES nicht erreichbar – keine Kasse, kein Kunde', async () => {
  const k = await organisation();
  const { dienst, aufrufe } = attrappe();
  const ungueltig = await starteBestellung(db, k, ADA, IN_AT, dienst, ADRESSEN, steuer({ status: 'ungueltig' }).umgebung);
  assert.deepEqual(ungueltig, {
    ok: false,
    meldung: 'Die USt-IdNr. ATU12345678 ist laut VIES nicht gültig. Bitte prüft die Nummer; ohne gültige Nummer können wir nicht ohne Umsatzsteuer abrechnen.',
  });
  const weg = await starteBestellung(db, k, ADA, IN_AT, dienst, ADRESSEN, steuer({ status: 'nicht_erreichbar' }).umgebung);
  assert.equal(weg.ok, false);
  assert.match((weg as { meldung: string }).meldung, /VIES\) ist gerade nicht erreichbar/);
  assert.deepEqual(aufrufe, [], 'Stripe bleibt unberührt');
  const nachweis = await db.vatCheck.findMany({ where: { organizationId: k.organisationId } });
  assert.deepEqual(nachweis.map((n) => n.valid), [false], 'nur die beantwortete Prüfung steht im Nachweis');
  assert.deepEqual(await aktionen(k), ['organization.created', 'billing.vat_checked']);
});

test('E7.4a: Deutschland ohne Steuersatz bestellt nicht; Inland fragt VIES nicht', async () => {
  const k = await organisation();
  const { dienst, aufrufe } = attrappe();
  const ohne = await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, steuer(undefined, null).umgebung);
  assert.deepEqual(ohne, { ok: false, meldung: 'Die Umsatzsteuer ist beim Zahlungsanbieter noch nicht eingerichtet. Bitte meldet euch bei uns.' });
  assert.deepEqual(aufrufe, []);
  const { umgebung, geprueft } = steuer();
  assert.equal((await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, umgebung)).ok, true);
  assert.deepEqual(geprueft, []);
});

test('E7.4a: Nachweise bleiben – eine Organisation mit Prüfung lässt sich nicht löschen', async () => {
  const k = await organisation();
  await starteBestellung(db, k, ADA, IN_AT, attrappe().dienst, ADRESSEN, STEUER);
  await assert.rejects(db.organization.delete({ where: { id: k.organisationId } }));
});

test('Nur Admins mit zweitem Faktor bestellen und öffnen das Portal', async () => {
  const k = await organisation();
  const { dienst } = attrappe();
  const lehrkraft = person(2, { zweiFaktoren: true });
  const e = await ladeEin(db, k, ADA, { rolle: 'TEACHER' });
  await loeseEin(db, lehrkraft, (e as { token: string }).token);
  const kL = (await kontext(db, lehrkraft.sub, k.kuerzel))!;
  await assert.rejects(starteBestellung(db, kL, lehrkraft, BESTELLUNG, dienst, ADRESSEN, STEUER), (f: unknown) => (f as OrganisationsFehler).code === 'verboten');
  await assert.rejects(aboUebersicht(db, k, { ...ADA, zweiFaktoren: false }), (f: unknown) => (f as OrganisationsFehler).code === 'zweiter-faktor');
  assert.deepEqual(await oeffnePortal(db, k, ADA, dienst, 'https://hub.example'), {
    ok: false,
    meldung: 'Für diese Organisation gibt es noch kein Abo.',
  });
});

test('Webhooks: Abo aktiv, Plätze folgen der Menge, Kündigung, Ende – genau einmal und im Protokoll', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, STEUER);
  const ende = new Date('2027-12-01T00:00:00Z');
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'active', intervall: 'year', plaetze: 5, laufzeitEnde: ende, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true, einzug: 'charge_automatically' });

  assert.deepEqual(await ereignis('evt_1', 'checkout.session.completed', { subscription: 'sub_1', customer: 'cus_1' }), { status: 200, ergebnis: 'verarbeitet' });
  assert.deepEqual(await ereignis('evt_1', 'checkout.session.completed', { subscription: 'sub_1', customer: 'cus_1' }), { status: 200, ergebnis: 'doppelt' });
  let org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'ACTIVE');
  assert.equal(org.seats, 5);
  const u = await aboUebersicht(db, k, ADA);
  assert.deepEqual(u, { plan: 'Team', status: 'active', statusText: 'aktiv', zahlweise: 'jährlich', perRechnung: false, plaetze: 5, laufzeitEnde: ende, kuendigungZumEnde: false, testmodus: true });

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
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, STEUER);
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'incomplete', intervall: 'month', plaetze: 6, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true, einzug: 'charge_automatically' });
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

  abos.set('sub_fremd', { id: 'sub_fremd', kundeId: 'cus_fremd', status: 'active', intervall: 'month', plaetze: 3, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: null, testmodus: true, einzug: 'charge_automatically' });
  assert.equal((await ereignis('evt_f', 'customer.subscription.created', { id: 'sub_fremd' })).status, 200);
  assert.equal(await db.billingSubscription.count(), 0);

  // Abo beim Anbieter noch nicht lesbar: 500, Ereignis bleibt offen; beim zweiten Versuch klappt es.
  assert.deepEqual(await ereignis('evt_spaet', 'customer.subscription.created', { id: 'sub_spaet' }), { status: 500, ergebnis: 'fehler' });
  abos.set('sub_spaet', { id: 'sub_spaet', kundeId: 'cus_1', status: 'active', intervall: 'month', plaetze: 4, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true, einzug: 'charge_automatically' });
  assert.deepEqual(await ereignis('evt_spaet', 'customer.subscription.created', { id: 'sub_spaet' }), { status: 200, ergebnis: 'verarbeitet' });
  assert.equal((await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } })).seats, 4);
});

test('Bestellung bei laufendem Abo abgewiesen; Portal danach erreichbar; Zahlung fehlgeschlagen im Protokoll', async () => {
  const k = await organisation();
  const { dienst, abos, ereignis } = attrappe();
  await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, STEUER);
  abos.set('sub_1', { id: 'sub_1', kundeId: 'cus_1', status: 'past_due', intervall: 'month', plaetze: 5, laufzeitEnde: null, kuendigungZumEnde: false, organisationId: k.organisationId, testmodus: true, einzug: 'charge_automatically' });
  await ereignis('evt_1', 'customer.subscription.created', { id: 'sub_1' });
  await ereignis('evt_2', 'invoice.payment_failed', { id: 'in_1', customer: 'cus_1' });
  assert.equal((await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } })).status, 'ACTIVE', 'in der Mahnfrist aktiv');
  const zweite = await starteBestellung(db, k, ADA, BESTELLUNG, dienst, ADRESSEN, STEUER);
  assert.equal(zweite.ok, false);
  assert.match((zweite as { meldung: string }).meldung, /schon ein Abo/);
  assert.deepEqual(await oeffnePortal(db, k, ADA, dienst, 'https://hub.example'), { ok: true, adresse: 'https://portal.example/cus_1' });
  const a = await aktionen(k);
  assert.ok(a.includes('billing.payment_overdue'));
  assert.ok(a.includes('billing.payment_failed'));
});
