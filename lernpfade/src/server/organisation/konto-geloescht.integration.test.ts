import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person, Rolle } from '../../domain/organisation/regeln.ts';
import { offeneAnfrage, zieheAnfrageZurueck } from '../abrechnung/angebote.ts';
import { verarbeiteKontoEreignis, type EreignisAntwort } from '../konto/konto-ereignis.ts';
import { sitzungGesperrt, sperreEintragen } from '../konto/sperrliste.ts';
import {
  aktualisiereAnzeigename,
  beendeMitgliedschaften,
  entferne,
  kontext,
  ladeEin,
  legeAn,
  loeseEin,
  protokoll,
  uebersicht,
  type OrgKontext,
} from './dienst.ts';
import { eigeneTeams, legeTeamAn, setzeFreigabe, team } from './teams.ts';

/**
 * Gelöschtes Konto gegen echtes Postgres: Nach `user.removed` hat die Person
 * im Hub keine Mitgliedschaft und keine Teamzugehörigkeit mehr, ihr Name steht
 * in keiner Angebotsanfrage, das Prüfprotokoll hält es je Organisation fest, und
 * die Organisation besteht weiter, auch ohne Admin. Braucht `TEST_DATABASE_URL` mit angewandten
 * Migrationen; leert die Tabellen vor jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const person = (n: number, name: string, zweiFaktoren = false): Person => ({
  sub: `35123456789012345${n}`,
  name,
  email: `person${n}@firma.example`,
  emailBestaetigt: true,
  zweiFaktoren,
});
const ADA = person(1, 'Ada Admin', true);
const BEA = person(2, 'Bea Zweitadmin', true);
const LENA = person(3, 'Lena Lernend');
const LIO = person(4, 'Lio Lernend');

const AKTION = 'membership.account-deleted';
const SCHLUESSEL = 'testschluessel-ereignisse-hub-0000';

async function organisation(name: string, admin: Person = ADA): Promise<OrgKontext> {
  const a = await legeAn(db, admin, name);
  assert.equal(a.ok, true, JSON.stringify(a));
  return (await kontext(db, admin.sub, (a as { kuerzel: string }).kuerzel))!;
}

async function nimmAuf(k: OrgKontext, p: Person, rolle: Rolle = 'LEARNER', teamId?: string): Promise<void> {
  const e = await ladeEin(db, k, ADA, { rolle, maxNutzungen: 1, team: teamId });
  assert.equal(e.ok, true, JSON.stringify(e));
  assert.equal((await loeseEin(db, p, (e as { token: string }).token)).ok, true);
}

async function neuesTeam(k: OrgKontext, name: string): Promise<string> {
  const t = await legeTeamAn(db, k, ADA, name);
  assert.equal(t.ok, true, JSON.stringify(t));
  return (await team(db, k, ADA, (t as { kuerzel: string }).kuerzel))!.id;
}

/** Eine Zustellung, wie ZITADEL sie schickt, mit derselben Wirkung wie in der Route. */
async function ereignis(art: string, sub: string): Promise<EreignisAntwort> {
  const inhalt = JSON.stringify({
    aggregateID: sub,
    aggregateType: 'user',
    event_type: art,
    created_at: new Date().toISOString(),
    event_payload: {},
  });
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', SCHLUESSEL).update(`${t}.${inhalt}`).digest('hex');
  return verarbeiteKontoEreignis(
    { contentType: 'application/json', signatur: `t=${t},v1=${v1}`, inhalt },
    SCHLUESSEL,
    {
      sperren: (s, vor) => sperreEintragen(db, s, vor),
      mitgliedschaftenBeenden: (s) => beendeMitgliedschaften(db, s),
    },
  );
}

/** Eine Angebotsanfrage dieser Person, wie `fordereAngebotAn` sie anlegt. */
const anfrage = (k: OrgKontext, p: Person, status: 'open' | 'accepted' | 'withdrawn' = 'open') =>
  db.offerRequest.create({
    data: {
      organizationId: k.organisationId,
      seats: 60,
      poNumber: 'PO-17',
      message: `Rückruf bitte, ${p.name}`,
      status,
      requestedBySub: p.sub,
      requestedByName: p.name,
      ...(status === 'open' ? {} : { closedAt: new Date() }),
    },
  });

const mitgliedschaften = (sub: string) => db.membership.count({ where: { sub } });
const eintraege = (organisationId?: string) =>
  db.auditEntry.findMany({ where: { action: AKTION, ...(organisationId ? { organizationId: organisationId } : {}) } });

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations, session_revocations CASCADE');
});
after(async () => db.$disconnect());

test('Strecke: user.removed beendet Mitgliedschaften und Teams in allen Organisationen, andere bleiben', async () => {
  const a = await organisation('Muster GmbH');
  const b = await organisation('Beispiel AG');
  const teamA = await neuesTeam(a, 'Vertrieb');
  const teamB = await neuesTeam(b, 'Support');
  await nimmAuf(a, LENA, 'LEARNER', teamA);
  await nimmAuf(a, LIO, 'LEARNER', teamA);
  await nimmAuf(b, LENA, 'TEACHER', teamB);
  const [eigenes] = await eigeneTeams(db, a, LENA);
  await setzeFreigabe(db, LENA, eigenes!.teamMitgliedId, true);
  const ids = new Map(
    (await db.membership.findMany({ where: { sub: LENA.sub } })).map((m) => [m.organizationId, m.id] as const),
  );
  assert.equal(ids.size, 2);

  const vorher = Date.now() - 60_000;
  assert.deepEqual(await ereignis('user.removed', LENA.sub), { status: 200 });

  assert.equal(await mitgliedschaften(LENA.sub), 0);
  assert.equal(await db.teamMembership.count({ where: { membershipId: { in: [...ids.values()] } } }), 0);
  assert.equal(await sitzungGesperrt(db, LENA.sub, vorher), true, 'die Sitzungen enden weiterhin');
  // Alles andere bleibt, der Platz ist frei.
  assert.equal(await mitgliedschaften(LIO.sub), 1);
  assert.equal(await db.teamMembership.count({ where: { teamId: teamA } }), 1);
  assert.equal(await mitgliedschaften(ADA.sub), 2);
  assert.equal((await uebersicht(db, a, ADA)).plaetze.belegt, 1);

  for (const [k, rolle] of [
    [a, 'Lernend'],
    [b, 'Lehrkraft'],
  ] as const) {
    const [e, ...mehr] = await eintraege(k.organisationId);
    assert.equal(mehr.length, 0, 'genau ein Eintrag je Organisation');
    assert.equal(e!.targetType, 'membership');
    assert.equal(e!.targetId, ids.get(k.organisationId));
    assert.equal(
      e!.summary,
      `Das Lernpfade-Konto eines Mitglieds (${rolle}) wurde gelöscht. Die Mitgliedschaft ist beendet.`,
    );
  }
});

test('der Eintrag nennt weder Name noch Adresse noch Kennung der Person; frühere Einträge bleiben', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, LENA);
  const vorher = await db.auditEntry.findMany({ orderBy: { id: 'asc' } });

  assert.deepEqual(await ereignis('user.removed', LENA.sub), { status: 200 });

  const [neu] = await eintraege();
  const text = JSON.stringify(neu);
  for (const angabe of [LENA.name, LENA.email!, LENA.sub]) assert.equal(text.includes(angabe), false, angabe);
  const nachher = await db.auditEntry.findMany({ where: { id: { not: neu!.id } }, orderBy: { id: 'asc' } });
  assert.deepEqual(nachher, vorher);
  // Admins sehen den Vorgang im Prüfprotokoll.
  assert.equal((await protokoll(db, k, ADA))[0]!.wer, 'Lernpfade-Konto');
});

test('die letzte Admin-Person: Organisation, Mitglieder und Rollen bleiben, niemand rückt nach', async () => {
  const k = await organisation('Muster GmbH');
  const teamId = await neuesTeam(k, 'Vertrieb');
  await nimmAuf(k, BEA, 'TEACHER');
  await nimmAuf(k, LENA, 'LEARNER', teamId);
  await aktualisiereAnzeigename(db, ADA);
  assert.equal(await db.membership.count({ where: { email: ADA.email } }), 1, 'Admin-Adresse gespeichert');
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } });

  assert.deepEqual(await ereignis('user.removed', ADA.sub), { status: 200 });

  assert.deepEqual(await db.organization.findUniqueOrThrow({ where: { id: k.organisationId } }), org);
  const rest = await db.membership.findMany({ where: { organizationId: k.organisationId }, orderBy: { sub: 'asc' } });
  assert.deepEqual(
    rest.map((m) => [m.sub, m.role]),
    [
      [BEA.sub, 'TEACHER'],
      [LENA.sub, 'LEARNER'],
    ],
  );
  assert.equal(await db.membership.count({ where: { email: ADA.email } }), 0, 'Admin-Adresse gelöscht');
  const [e] = await eintraege(k.organisationId);
  assert.equal(
    e!.summary,
    'Das Lernpfade-Konto eines Mitglieds (Admin) wurde gelöscht. Die Mitgliedschaft ist beendet. Die Organisation hat seitdem keinen Admin.',
  );
  // Lehrkräfte arbeiten weiter: Sie sehen die Mitglieder und laden ein.
  const beas = (await kontext(db, BEA.sub, k.kuerzel))!;
  assert.equal((await uebersicht(db, beas, BEA)).mitglieder.length, 2);
  assert.equal((await ladeEin(db, beas, BEA, { rolle: 'LEARNER', maxNutzungen: 1 })).ok, true);
});

test('mit zweitem Admin meldet die Löschung keine Organisation ohne Admin', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, BEA, 'ADMIN');
  assert.deepEqual(await beendeMitgliedschaften(db, ADA.sub), { beendet: 1, ohneAdmin: [], fehler: [] });
  assert.equal((await eintraege())[0]!.summary.includes('keinen Admin'), false);
});

test('beide Admins gleichzeitig gelöscht: genau eine Löschung meldet die Organisation ohne Admin', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, BEA, 'ADMIN');
  const beide = await Promise.all([beendeMitgliedschaften(db, ADA.sub), beendeMitgliedschaften(db, BEA.sub)]);
  assert.deepEqual(beide.flatMap((e) => e.ohneAdmin), [k.organisationId]);
  assert.equal(await db.membership.count(), 0);
  assert.equal((await eintraege()).length, 2);
});

test('doppelt oder gleichzeitig zugestellt: ein Eintrag; schon entfernt oder nie Mitglied: keiner', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, LENA);
  await Promise.all([1, 2, 3].map(() => ereignis('user.removed', LENA.sub)));
  assert.deepEqual(await ereignis('user.removed', LENA.sub), { status: 200 });
  assert.equal((await eintraege()).length, 1);

  await nimmAuf(k, LIO);
  const lio = await db.membership.findFirstOrThrow({ where: { sub: LIO.sub } });
  assert.deepEqual(await entferne(db, k, ADA, lio.id), { ok: true });
  assert.deepEqual(await ereignis('user.removed', LIO.sub), { status: 200 });
  assert.deepEqual(await ereignis('user.removed', '351234567890123499'), { status: 200 });
  assert.equal((await eintraege()).length, 1);
});

test('Passworttausch, Sperre und Deaktivierung beenden keine Mitgliedschaft', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, LENA);
  for (const art of ['user.human.password.changed', 'user.locked', 'user.deactivated']) {
    assert.deepEqual(await ereignis(art, LENA.sub), { status: 200 });
  }
  assert.equal(await mitgliedschaften(LENA.sub), 1);
  assert.equal((await eintraege()).length, 0);
});

test('scheitert eine Organisation, bleibt dort alles beim Alten, die übrigen enden, und der Hub meldet 503', async () => {
  const a = await organisation('Muster GmbH');
  const b = await organisation('Beispiel AG');
  await nimmAuf(a, LENA);
  await nimmAuf(b, LENA);
  // Der Protokolleintrag für diese eine Organisation scheitert in der Datenbank.
  await db.$executeRawUnsafe(
    `ALTER TABLE audit_entries ADD CONSTRAINT test_kein_eintrag CHECK (NOT ("organizationId" = '${a.organisationId}' AND action = '${AKTION}'))`,
  );
  try {
    assert.deepEqual(await ereignis('user.removed', LENA.sub), { status: 503, error: 'temporarily_unavailable' });
  } finally {
    await db.$executeRawUnsafe('ALTER TABLE audit_entries DROP CONSTRAINT test_kein_eintrag');
  }
  const rest = await db.membership.findMany({ where: { sub: LENA.sub } });
  assert.deepEqual(rest.map((m) => m.organizationId), [a.organisationId], 'ohne Eintrag kein Ende der Mitgliedschaft');

  // Erneut zugestellt, holt der Hub den Rest nach.
  assert.deepEqual(await ereignis('user.removed', LENA.sub), { status: 200 });
  assert.equal(await mitgliedschaften(LENA.sub), 0);
  assert.equal((await eintraege()).length, 2);
});

test('Angebotsanfragen: Kennung, Name und Nachricht fallen weg, die Anfrage der Organisation bleibt', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, BEA, 'ADMIN');
  const alt = await anfrage(k, ADA, 'withdrawn');
  const offen = await anfrage(k, ADA);
  const vonBea = await anfrage(k, BEA, 'accepted');

  assert.deepEqual(await ereignis('user.removed', ADA.sub), { status: 200 });

  const ohnePerson = { requestedBySub: '', requestedByName: '', message: null };
  const danach = new Map((await db.offerRequest.findMany()).map((a) => [a.id, a] as const));
  assert.deepEqual(danach.get(alt.id), { ...alt, ...ohnePerson });
  assert.deepEqual(danach.get(offen.id), { ...offen, ...ohnePerson });
  assert.deepEqual(danach.get(vonBea.id), vonBea, 'die Anfrage einer anderen Person bleibt, wie sie ist');
  const [e, ...mehr] = await eintraege(k.organisationId);
  assert.equal(mehr.length, 0);
  assert.equal(
    e!.summary,
    'Das Lernpfade-Konto eines Mitglieds (Admin) wurde gelöscht. Die Mitgliedschaft ist beendet. Die Angaben zur Person sind aus 2 Angebotsanfragen entfernt.',
  );

  // Der andere Admin sieht die offene Anfrage weiter, ohne Namen, und kann sie zurückziehen.
  const beas = (await kontext(db, BEA.sub, k.kuerzel))!;
  assert.deepEqual(await offeneAnfrage(db, beas, BEA), {
    plaetze: 60,
    angefragtAm: offen.createdAt,
    bestellnummer: 'PO-17',
    von: null,
  });
  assert.deepEqual(await zieheAnfrageZurueck(db, beas, BEA, { senden: async () => ({ ok: true }) }), { ok: true });
});

test('auch nach dem Austritt: Der Name fällt aus der Anfrage, ein eigener Eintrag hält es ohne Namen fest', async () => {
  const k = await organisation('Muster GmbH');
  const andere = await organisation('Beispiel AG');
  await nimmAuf(k, BEA, 'ADMIN');
  await anfrage(k, BEA);
  await anfrage(andere, ADA);
  const bea = await db.membership.findFirstOrThrow({ where: { sub: BEA.sub } });
  assert.deepEqual(await entferne(db, k, ADA, bea.id), { ok: true });
  assert.equal(await db.offerRequest.count({ where: { requestedByName: BEA.name } }), 1, 'der Austritt ändert nichts');
  const vorher = new Set((await db.auditEntry.findMany()).map((e) => e.id));

  await Promise.all([1, 2, 3].map(() => ereignis('user.removed', BEA.sub)));

  assert.equal(await db.offerRequest.count({ where: { OR: [{ requestedByName: BEA.name }, { requestedBySub: BEA.sub }] } }), 0);
  assert.equal(await db.offerRequest.count({ where: { requestedBySub: ADA.sub, requestedByName: ADA.name } }), 1);
  const neu = (await db.auditEntry.findMany()).filter((e) => !vorher.has(e.id));
  assert.equal(neu.length, 1, 'ein Eintrag, auch bei dreifacher Zustellung');
  const { action, organizationId, actorSub, targetType, targetId, summary } = neu[0]!;
  assert.deepEqual(
    { action, organizationId, actorSub, targetType, targetId, summary },
    {
      action: 'billing.offer_person_removed',
      organizationId: k.organisationId,
      actorSub: 'lernpfade-konto',
      targetType: 'organization',
      targetId: k.organisationId,
      summary:
        'Das Lernpfade-Konto eines früheren Mitglieds wurde gelöscht. Die Angaben zur Person sind aus einer Angebotsanfrage entfernt.',
    },
  );
});

test('scheitert der Eintrag, bleibt auch der Name in der Anfrage; erneut zugestellt, fällt er weg', async () => {
  const k = await organisation('Muster GmbH');
  await nimmAuf(k, BEA, 'ADMIN');
  const vorher = await anfrage(k, BEA);
  await db.$executeRawUnsafe(`ALTER TABLE audit_entries ADD CONSTRAINT test_kein_eintrag CHECK (action <> '${AKTION}')`);
  try {
    assert.deepEqual(await ereignis('user.removed', BEA.sub), { status: 503, error: 'temporarily_unavailable' });
  } finally {
    await db.$executeRawUnsafe('ALTER TABLE audit_entries DROP CONSTRAINT test_kein_eintrag');
  }
  assert.deepEqual(await db.offerRequest.findUniqueOrThrow({ where: { id: vorher.id } }), vorher);
  assert.deepEqual(await ereignis('user.removed', BEA.sub), { status: 200 });
  assert.equal(await db.offerRequest.count({ where: { requestedByName: BEA.name } }), 0);
});
