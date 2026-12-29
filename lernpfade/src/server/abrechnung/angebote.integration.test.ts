import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { kontext, ladeEin, legeAn, loeseEin, OrganisationsFehler, type OrgKontext } from '../organisation/dienst.ts';
import type { Mail, MailVersand } from '../mail/versand.ts';
import { aboUebersicht, verarbeiteEreignis } from './abos.ts';
import { fordereAngebotAn, offeneAnfrage, zieheAnfrageZurueck } from './angebote.ts';
import type { UstPruefErgebnis, UstPruefung } from './vies.ts';
import { EreignisUngueltig, type AboStand, type Ereignis, type Zahlungsdienst } from './zahlungsdienst.ts';

/** E7.5a gegen echtes Postgres, mit nachgebautem Zahlungsdienst, VIES und Mailversand. */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const person = (n: number, extra: Partial<Person> = {}): Person => ({
  sub: `sub-${n}`,
  name: `Person ${n}`,
  email: `person${n}@konzern.example`,
  emailBestaetigt: true,
  zweiFaktoren: false,
  ...extra,
});
const ADA = person(1, { name: 'Ada Admin', zweiFaktoren: true });
const SEITE = 'https://hub.example/organisation/konzern';

async function organisation(): Promise<OrgKontext> {
  const a = await legeAn(db, ADA, 'Konzern');
  assert.equal(a.ok, true);
  return (await kontext(db, ADA.sub, (a as { kuerzel: string }).kuerzel))!;
}

function umgebung(vies: UstPruefErgebnis = { status: 'gueltig', kennung: 'WAPI1' }, mailOk = true) {
  const abos = new Map<string, AboStand>();
  const kunden: Array<{ firma: string; bestellnummer: string | null | undefined; steuerfall: string }> = [];
  const mails: Mail[] = [];
  const dienst: Zahlungsdienst = {
    testmodus: true,
    preisId: async () => null,
    kunde: async (d) => (kunden.push({ firma: d.rechnung.firma, bestellnummer: d.bestellnummer, steuerfall: d.rechnung.steuerfall }), d.kundeId ?? 'cus_k'),
    checkout: async () => 'https://kasse.example',
    portal: async () => 'https://portal.example',
    abo: async (id) => abos.get(id)!,
    ereignis: (rohtext, signatur): Ereignis => {
      if (signatur !== 'gültig') throw new EreignisUngueltig();
      return JSON.parse(rohtext) as Ereignis;
    },
  };
  const ust: UstPruefung = { pruefe: async () => vies };
  const mail: MailVersand = { senden: async (m) => (mails.push(m), mailOk ? { ok: true } : { ok: false, status: 500 }) };
  const ereignis = (id: string, typ: string, objekt: Ereignis['objekt']) =>
    verarbeiteEreignis(db, dienst, JSON.stringify({ id, typ, objekt }), 'gültig');
  return { dienst, ust, mail, abos, kunden, mails, ereignis };
}

const ANFRAGE = {
  plaetze: '60',
  firma: 'Konzern AG',
  strasse: 'Allee 1',
  plz: '10115',
  ort: 'Berlin',
  land: 'DE',
  ustId: '',
  bestellnummer: 'PO-17',
  nachricht: 'Start im Januar',
  alsUnternehmen: 'on',
};

async function aktionen(k: OrgKontext): Promise<string[]> {
  const e = await db.auditEntry.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } });
  return e.map((x) => x.action);
}

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations, stripe_events CASCADE');
});
after(async () => db.$disconnect());

test('Anfrage: Kunde mit Bestellnummer, offene Anfrage, Mail an SBS mit Antwort an die Person', async () => {
  const k = await organisation();
  const u = umgebung();
  assert.deepEqual(await fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE }), { ok: true });
  assert.deepEqual(u.kunden, [{ firma: 'Konzern AG', bestellnummer: 'PO-17', steuerfall: 'inland' }]);
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.stripeCustomerId, 'cus_k');
  const offen = await offeneAnfrage(db, k, ADA);
  assert.equal(offen?.plaetze, 60);
  assert.equal(offen?.bestellnummer, 'PO-17');
  assert.equal(offen?.von, 'Ada Admin');
  assert.equal(u.mails.length, 1);
  assert.equal(u.mails[0]?.an, 'info@sbsdeutschland.com');
  assert.equal(u.mails[0]?.antwortAn, 'person1@konzern.example');
  assert.equal(u.mails[0]?.betreff, '[Testmodus] Angebotsanfrage: Konzern, 60 Plätze');
  assert.match(u.mails[0]!.text, /Bestellnummer: PO-17/);
  assert.match(u.mails[0]!.text, /Seite: https:\/\/hub\.example\/organisation\/konzern/);
  assert.deepEqual(await aktionen(k), ['organization.created', 'billing.offer_requested']);

  // Eine zweite Anfrage, solange die erste offen ist: Hinweis, keine zweite Mail.
  const zweite = await fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE });
  assert.equal(zweite.ok, false);
  assert.match((zweite as { meldung: string }).meldung, /liegt uns vor\. Zieht sie zurück/);
  assert.equal(u.mails.length, 1);

  // Zurückziehen: Protokoll und Mail; danach geht eine neue Anfrage.
  assert.deepEqual(await zieheAnfrageZurueck(db, k, ADA, u.mail), { ok: true });
  assert.equal(await offeneAnfrage(db, k, ADA), null);
  assert.equal(u.mails[1]?.betreff, 'Angebotsanfrage zurückgezogen: Konzern');
  assert.deepEqual(await zieheAnfrageZurueck(db, k, ADA, u.mail), { ok: false, meldung: 'Es gibt keine offene Anfrage.' });
  assert.equal((await fordereAngebotAn(db, k, ADA, { ...ANFRAGE, plaetze: '80' }, u.dienst, u.ust, { mail: u.mail, adresse: SEITE })).ok, true);
  assert.deepEqual(
    (await db.offerRequest.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } })).map((a) => [a.seats, a.status]),
    [
      [60, 'withdrawn'],
      [80, 'open'],
    ],
  );
});

test('Anfrage: Regeln, VIES und Rechte vor jeder Wirkung', async () => {
  const k = await organisation();
  const u = umgebung({ status: 'ungueltig' });
  const zuWenig = await fordereAngebotAn(db, k, ADA, { ...ANFRAGE, plaetze: '49' }, u.dienst, u.ust, { mail: u.mail, adresse: SEITE });
  assert.match((zuWenig as { meldung: string }).meldung, /ab 50 Plätzen/);
  const ungueltig = await fordereAngebotAn(db, k, ADA, { ...ANFRAGE, land: 'AT', plz: '1010', ort: 'Wien', ustId: 'ATU12345678' }, u.dienst, u.ust, { mail: u.mail, adresse: SEITE });
  assert.match((ungueltig as { meldung: string }).meldung, /laut VIES nicht gültig/);
  assert.deepEqual(u.kunden, []);
  assert.deepEqual(u.mails, []);
  assert.equal(await db.offerRequest.count(), 0);

  const lehrkraft = person(2, { zweiFaktoren: true });
  const e = await ladeEin(db, k, ADA, { rolle: 'TEACHER' });
  await loeseEin(db, lehrkraft, (e as { token: string }).token);
  const kL = (await kontext(db, lehrkraft.sub, k.kuerzel))!;
  await assert.rejects(
    fordereAngebotAn(db, kL, lehrkraft, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE }),
    (f: unknown) => (f as OrganisationsFehler).code === 'verboten',
  );
});

test('Anfrage ohne Mailversand oder bei Fehler: steht trotzdem, der Fehler im Log', async () => {
  const k = await organisation();
  const fehler = console.error;
  const log: string[] = [];
  console.error = (m: string) => void log.push(m);
  try {
    const u = umgebung(undefined, false);
    assert.equal((await fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE })).ok, true);
    await zieheAnfrageZurueck(db, k, ADA, null);
  } finally {
    console.error = fehler;
  }
  assert.equal(log.length, 2);
  for (const zeile of log) {
    assert.equal(JSON.parse(zeile).message, 'angebotsanfrage_mail_fehlgeschlagen');
    assert.doesNotMatch(zeile, /konzern\.example|PO-17/, 'keine Adressen oder Inhalte im Log');
  }
});

test('Angebot angenommen: Abo per Rechnung, Plätze, Anfrage erledigt, überfällige Rechnung im Protokoll', async () => {
  const k = await organisation();
  const u = umgebung();
  await fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE });
  // Das Abo entsteht bei Stripe aus dem Angebot; Metadaten setzt dort niemand, der Kunde genügt.
  u.abos.set('sub_u', {
    id: 'sub_u',
    kundeId: 'cus_k',
    status: 'active',
    intervall: 'year',
    plaetze: 60,
    laufzeitEnde: null,
    kuendigungZumEnde: false,
    organisationId: null,
    testmodus: true,
    einzug: 'send_invoice',
  });
  assert.equal((await u.ereignis('evt_1', 'customer.subscription.created', { id: 'sub_u', customer: 'cus_k' })).status, 200);
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });
  assert.equal(org.status, 'ACTIVE');
  assert.equal(org.seats, 60);
  assert.equal(await offeneAnfrage(db, k, ADA), null);
  assert.equal((await db.offerRequest.findFirstOrThrow({ where: { organizationId: k.organisationId } })).status, 'accepted');
  const ueberblick = await aboUebersicht(db, k, ADA);
  assert.equal(ueberblick?.plan, 'Unternehmen');
  assert.equal(ueberblick?.perRechnung, true);
  assert.equal(ueberblick?.plaetze, 60);

  await u.ereignis('evt_2', 'invoice.overdue', { id: 'in_1', customer: 'cus_k' });
  const eintraege = await db.auditEntry.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } });
  assert.deepEqual(
    eintraege.map((e) => e.action),
    ['organization.created', 'billing.offer_requested', 'billing.subscription_started', 'billing.offer_accepted', 'billing.invoice_overdue'],
  );
  assert.equal(eintraege[2]?.summary, 'Das Abo für Unternehmen ist aktiv: 60 Plätze, jährlich, Zahlung per Rechnung.');
  assert.equal(eintraege[4]?.summary, 'Eine Rechnung ist überfällig: Das Zahlungsziel ist überschritten.');
});

test('Zwei Anfragen zugleich: nur eine ändert den Kunden bei Stripe', async () => {
  const k = await organisation();
  await db.organization.update({ where: { id: k.organisationId }, data: { stripeCustomerId: 'cus_k' } });
  const u = umgebung();
  const ergebnisse = await Promise.all([
    fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE }),
    fordereAngebotAn(db, k, ADA, { ...ANFRAGE, firma: 'Andere AG', bestellnummer: 'PO-99' }, u.dienst, u.ust, { mail: u.mail, adresse: SEITE }),
  ]);
  assert.deepEqual(ergebnisse.map((e) => e.ok).sort(), [false, true]);
  assert.equal(u.kunden.length, 1, 'nur die gespeicherte Anfrage erreicht Stripe');
  const offen = await db.offerRequest.findFirstOrThrow({ where: { organizationId: k.organisationId, status: 'open' } });
  assert.equal(offen.poNumber, u.kunden[0]?.bestellnummer);
  assert.equal(u.mails.length, 1);
});

test('Stripe nicht erreichbar: keine Anfrage, kein Protokoll, keine Mail', async () => {
  const k = await organisation();
  const u = umgebung();
  u.dienst.kunde = async () => {
    throw new Error('Stripe nicht erreichbar');
  };
  await assert.rejects(fordereAngebotAn(db, k, ADA, ANFRAGE, u.dienst, u.ust, { mail: u.mail, adresse: SEITE }), /nicht erreichbar/);
  assert.equal(await db.offerRequest.count(), 0);
  assert.deepEqual(await aktionen(k), ['organization.created']);
  assert.deepEqual(u.mails, []);
});

test('Die Datenbank lässt nur eine offene Anfrage je Organisation zu', async () => {
  const k = await organisation();
  const zeile = { organizationId: k.organisationId, seats: 60, requestedBySub: ADA.sub, requestedByName: ADA.name };
  await db.offerRequest.create({ data: zeile });
  await assert.rejects(db.offerRequest.create({ data: zeile }), (f: unknown) => (f as { code?: string }).code === 'P2002');
  await db.offerRequest.create({ data: { ...zeile, status: 'withdrawn' } });
  await assert.rejects(db.offerRequest.create({ data: { ...zeile, seats: 20 } }), 'mindestens 50 Plätze');
});
