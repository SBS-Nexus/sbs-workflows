import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { aendereRolle, kontext, ladeEin, legeAn, loeseEin, OrganisationsFehler, type OrgKontext } from './dienst.ts';
import {
  domainAngebote,
  domainsVon,
  entferneDomain,
  fuegeDomainHinzu,
  pruefeDomainEintrag,
  schalteDomainBeitritt,
  treteUeberDomainBei,
  type TxtAbfrage,
} from './domains.ts';
import { DnsFehler } from './dns.ts';

/** E5.4 gegen echtes Postgres; wie dienst.integration.test.ts. */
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

async function organisation(name = 'Muster GmbH', admin = ADA): Promise<OrgKontext> {
  const a = await legeAn(db, admin, name);
  assert.equal(a.ok, true);
  return (await kontext(db, admin.sub, (a as { kuerzel: string }).kuerzel))!;
}

/** DNS-Attrappe: liefert für jeden Namen, was gerade eingetragen ist. */
function dns(): { abfrage: TxtAbfrage; setze: (name: string, werte: string[]) => void } {
  const eintraege = new Map<string, string[]>();
  return {
    abfrage: async (name) => eintraege.get(name) ?? [],
    setze: (name, werte) => eintraege.set(name, werte),
  };
}

async function bestaetigteDomain(k: OrgKontext, domain = 'firma.de', admin = ADA): Promise<string> {
  const h = await fuegeDomainHinzu(db, k, admin, domain);
  assert.equal(h.ok, true, JSON.stringify(h));
  const eintrag = (await domainsVon(db, k, admin)).find((d) => d.domain === domain)!;
  const d = dns();
  d.setze(eintrag.txtName, [eintrag.txtWert]);
  const p = await pruefeDomainEintrag(db, k, admin, eintrag.id, d.abfrage);
  assert.equal(p.ok, true, JSON.stringify(p));
  return eintrag.id;
}

async function aktionen(k: OrgKontext): Promise<string[]> {
  const e = await db.auditEntry.findMany({ where: { organizationId: k.organisationId }, orderBy: { createdAt: 'asc' } });
  return e.map((x) => x.action);
}

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
});
after(async () => db.$disconnect());

test('Domain hinzufügen: geprüft, keine Freemail, keine Doppelung, höchstens zehn', async () => {
  const k = await organisation();
  assert.deepEqual(await fuegeDomainHinzu(db, k, ADA, 'gmail.com'), {
    ok: false,
    meldung: 'Domains von E-Mail-Anbietern für alle und die Domains von Lernpfade lassen sich nicht beanspruchen.',
  });
  assert.equal((await fuegeDomainHinzu(db, k, ADA, 'Firma.DE')).ok, true);
  assert.deepEqual(await fuegeDomainHinzu(db, k, ADA, 'firma.de'), { ok: false, meldung: 'Diese Domain steht schon in der Liste.' });
  const [eintrag] = await domainsVon(db, k, ADA);
  assert.equal(eintrag?.domain, 'firma.de');
  assert.equal(eintrag?.bestaetigtAm, null);
  assert.equal(eintrag?.txtName, '_lernpfade-verifizierung.firma.de');
  assert.match(eintrag?.txtWert ?? '', /^lernpfade-verifizierung=[A-Za-z0-9_-]{24}$/);
  for (let i = 2; i <= 10; i += 1) assert.equal((await fuegeDomainHinzu(db, k, ADA, `firma${i}.de`)).ok, true);
  assert.deepEqual(await fuegeDomainHinzu(db, k, ADA, 'firma11.de'), {
    ok: false,
    meldung: 'Eine Organisation kann höchstens 10 Domains führen.',
  });
});

test('Nur Admins mit zweitem Faktor verwalten Domains', async () => {
  const k = await organisation();
  const lehrkraft = person(2, { zweiFaktoren: true });
  const e = await ladeEin(db, k, ADA, { rolle: 'TEACHER' });
  assert.equal((await loeseEin(db, lehrkraft, (e as { token: string }).token)).ok, true);
  const kL = (await kontext(db, lehrkraft.sub, k.kuerzel))!;
  await assert.rejects(fuegeDomainHinzu(db, kL, lehrkraft, 'firma.de'), (f: unknown) => (f as OrganisationsFehler).code === 'verboten');
  await assert.rejects(
    fuegeDomainHinzu(db, k, { ...ADA, zweiFaktoren: false }, 'firma.de'),
    (f: unknown) => (f as OrganisationsFehler).code === 'zweiter-faktor',
  );
});

test('Bestätigen: ohne Eintrag nicht, falscher Wert nicht, DNS-Ausfall höflich, richtiger Wert schon', async () => {
  const k = await organisation();
  await fuegeDomainHinzu(db, k, ADA, 'firma.de');
  const [eintrag] = await domainsVon(db, k, ADA);
  const d = dns();
  const ohne = await pruefeDomainEintrag(db, k, ADA, eintrag!.id, d.abfrage);
  assert.equal(ohne.ok, false);
  assert.match((ohne as { meldung: string }).meldung, /noch kein TXT-Eintrag/);
  d.setze(eintrag!.txtName, ['lernpfade-verifizierung=falsch']);
  assert.match(((await pruefeDomainEintrag(db, k, ADA, eintrag!.id, d.abfrage)) as { meldung: string }).meldung, /nicht der erwartete Wert/);
  const ausfall = await pruefeDomainEintrag(db, k, ADA, eintrag!.id, async () => {
    throw new DnsFehler('weg');
  });
  assert.match((ausfall as { meldung: string }).meldung, /nicht geantwortet/);
  assert.notEqual((await domainsVon(db, k, ADA))[0]?.zuletztGeprueft, null);
  d.setze(eintrag!.txtName, ['v=spf1 -all', eintrag!.txtWert]);
  assert.deepEqual(await pruefeDomainEintrag(db, k, ADA, eintrag!.id, d.abfrage), { ok: true, domain: 'firma.de' });
  assert.notEqual((await domainsVon(db, k, ADA))[0]?.bestaetigtAm, null);
  assert.deepEqual(await aktionen(k), ['organization.created', 'domain.added', 'domain.verified']);
});

test('Eine Domain ist höchstens für eine Organisation bestätigt', async () => {
  const k1 = await organisation('Erste GmbH');
  await bestaetigteDomain(k1);
  const zweiteAdmin = person(9, { name: 'Zweite Admin', zweiFaktoren: true });
  const k2 = await organisation('Zweite GmbH', zweiteAdmin);
  assert.equal((await fuegeDomainHinzu(db, k2, zweiteAdmin, 'firma.de')).ok, true);
  const [eintrag] = await domainsVon(db, k2, zweiteAdmin);
  const d = dns();
  d.setze(eintrag!.txtName, [eintrag!.txtWert]);
  const r = await pruefeDomainEintrag(db, k2, zweiteAdmin, eintrag!.id, d.abfrage);
  assert.equal(r.ok, false);
  assert.match((r as { meldung: string }).meldung, /bereits für eine andere Organisation bestätigt/);
  assert.equal((r as { meldung: string }).meldung.includes('Erste GmbH'), false, 'nennt die andere Organisation nicht');
});

test('Beitritt per Domain: bestätigte Adresse genau dieser Domain, als Lernend, Plätze gelten, Protokoll', async () => {
  const k = await organisation();
  const domainId = await bestaetigteDomain(k);

  const fremd = person(3, { email: 'gast@anders.de' });
  assert.deepEqual(await domainAngebote(db, fremd), []);
  assert.deepEqual(await treteUeberDomainBei(db, fremd, domainId), { ok: false, grund: 'adresse-falsch' });

  const sub = person(4, { email: 'ada@vertrieb.firma.de' });
  assert.deepEqual(await treteUeberDomainBei(db, sub, domainId), { ok: false, grund: 'adresse-falsch' });

  const offen = person(5, { emailBestaetigt: false });
  const angebot = await domainAngebote(db, offen);
  assert.equal(angebot.length, 1, 'Angebot sichtbar, damit die Seite sagen kann, was fehlt');
  assert.deepEqual(await treteUeberDomainBei(db, offen, domainId), { ok: false, grund: 'adresse-unbestaetigt' });

  const lena = person(6, { name: 'Lena Lernend', email: 'Lena@Firma.de' });
  assert.deepEqual(await domainAngebote(db, lena), [
    { domainId, domain: 'firma.de', organisation: 'Muster GmbH', freiePlaetze: 10 },
  ]);
  assert.deepEqual(await treteUeberDomainBei(db, lena, domainId), { ok: true, kuerzel: k.kuerzel });
  const kLena = await kontext(db, lena.sub, k.kuerzel);
  assert.equal(kLena?.rolle, 'LEARNER');
  assert.deepEqual(await domainAngebote(db, lena), [], 'Mitglieder sehen kein Angebot mehr');
  assert.deepEqual(await treteUeberDomainBei(db, lena, domainId), { ok: false, grund: 'schon-mitglied' });
  const eintraege = await db.auditEntry.findMany({ where: { organizationId: k.organisationId, action: 'member.joined_by_domain' } });
  assert.equal(eintraege[0]?.summary, 'Lena Lernend ist über die Domain firma.de als Lernend beigetreten.');
});

test('Domain-Beitritt füllt nur freie Plätze, auch bei gleichzeitigen Beitritten', async () => {
  const k = await organisation();
  await db.organization.update({ where: { id: k.organisationId }, data: { seats: 2 } });
  const domainId = await bestaetigteDomain(k);
  const ergebnisse = await Promise.all([3, 4, 5, 6].map((n) => treteUeberDomainBei(db, person(n), domainId)));
  assert.equal(ergebnisse.filter((e) => e.ok).length, 2);
  assert.equal(ergebnisse.filter((e) => !e.ok && e.grund === 'voll').length, 2);
  assert.equal(await db.membership.count({ where: { organizationId: k.organisationId, role: 'LEARNER' } }), 2);
});

test('Ausgeschaltet, gesperrt oder entfernt: kein Beitritt; Mitglieder bleiben', async () => {
  const k = await organisation();
  const domainId = await bestaetigteDomain(k);
  await schalteDomainBeitritt(db, k, ADA, domainId, false);
  assert.deepEqual(await domainAngebote(db, person(3)), []);
  assert.deepEqual(await treteUeberDomainBei(db, person(3), domainId), { ok: false, grund: 'geschlossen' });
  await schalteDomainBeitritt(db, k, ADA, domainId, true);
  assert.equal((await treteUeberDomainBei(db, person(3), domainId)).ok, true);

  await db.organization.update({ where: { id: k.organisationId }, data: { status: 'SUSPENDED' } });
  assert.deepEqual(await domainAngebote(db, person(4)), []);
  assert.deepEqual(await treteUeberDomainBei(db, person(4), domainId), { ok: false, grund: 'gesperrt' });
  await db.organization.update({ where: { id: k.organisationId }, data: { status: 'TRIAL' } });

  await entferneDomain(db, k, ADA, domainId);
  assert.deepEqual(await treteUeberDomainBei(db, person(4), domainId), { ok: false, grund: 'ungueltig' });
  assert.notEqual(await kontext(db, person(3).sub, k.kuerzel), null, 'wer beigetreten ist, bleibt');
  assert.deepEqual(await aktionen(k), [
    'organization.created',
    'domain.added',
    'domain.verified',
    'domain.join_disabled',
    'domain.join_enabled',
    'member.joined_by_domain',
    'domain.removed',
  ]);
});

test('Domains einer anderen Organisation sind nicht erreichbar', async () => {
  const k1 = await organisation('Erste GmbH');
  const domainId = await bestaetigteDomain(k1);
  const zweiteAdmin = person(9, { zweiFaktoren: true });
  const k2 = await organisation('Zweite GmbH', zweiteAdmin);
  for (const schritt of [
    () => schalteDomainBeitritt(db, k2, zweiteAdmin, domainId, false),
    () => entferneDomain(db, k2, zweiteAdmin, domainId),
    () => pruefeDomainEintrag(db, k2, zweiteAdmin, domainId, async () => []),
  ]) {
    await assert.rejects(schritt(), (f: unknown) => (f as OrganisationsFehler).code === 'nicht-gefunden');
  }
  // Eine beförderte Lehrkraft der ersten Organisation darf es auch nicht.
  const t = person(7, { zweiFaktoren: true });
  const e = await ladeEin(db, k1, ADA, { rolle: 'LEARNER' });
  await loeseEin(db, t, (e as { token: string }).token);
  const mitglied = await db.membership.findFirstOrThrow({ where: { sub: t.sub } });
  await aendereRolle(db, k1, ADA, mitglied.id, 'TEACHER');
  const kT = (await kontext(db, t.sub, k1.kuerzel))!;
  await assert.rejects(entferneDomain(db, kT, t, domainId), (f: unknown) => (f as OrganisationsFehler).code === 'verboten');
});
