import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { aboUebersicht } from '../abrechnung/abos.ts';
import { offeneAnfrage, zieheAnfrageZurueck } from '../abrechnung/angebote.ts';
import {
  aendereRolle,
  benenneUm,
  entferne,
  kontext,
  ladeEin,
  legeAn,
  loeseEin,
  organisationenVon,
  OrganisationsFehler,
  protokoll,
  uebersicht,
  verlasse,
  widerrufe,
  type OrgKontext,
} from './dienst.ts';
import {
  domainsVon,
  entferneDomain,
  fuegeDomainHinzu,
  pruefeDomainEintrag,
  schalteDomainBeitritt,
  type TxtAbfrage,
} from './domains.ts';
import {
  eigeneLernplaene,
  entferneEintrag,
  fuegeEintragHinzu,
  legePlanAn,
  loeschePlan,
  planDesTeams,
  verschiebeEintrag,
} from './lernplan.ts';
import {
  archiviereTeam,
  eigeneTeams,
  entferneAusTeam,
  fuegeHinzu,
  legeTeamAn,
  setzeFreigabe,
  team,
  teamsVon,
} from './teams.ts';
import { teamStand } from './teamstand.ts';

/**
 * Isolationssuite (Roadmap E08B, Tor MANDANTEN): Aus einer Organisation heraus
 * wird jede Ressource einer fremden Organisation angegriffen, mit der
 * stärksten Rolle (Admin mit zweitem Faktor). Erwartet wird jedes Mal eine
 * Abweisung, und die fremde Organisation ist danach Zeile für Zeile
 * unverändert. Lesende Wege dürfen nichts aus der fremden Organisation
 * enthalten; dafür trägt Organisation B in jedem Namen die Marke
 * `Beta-Geheim`, und alle ihre Kennungen werden mitgesucht.
 *
 * Braucht `TEST_DATABASE_URL` mit angewandten Migrationen, wie die übrigen
 * Integrationstests.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const JETZT = new Date('2026-12-10T12:00:00Z');
const MARKE = 'Beta-Geheim';

const person = (sub: string, name: string, extra: Partial<Person> = {}): Person => ({
  sub,
  name,
  email: `${sub}@firma.de`,
  emailBestaetigt: true,
  zweiFaktoren: false,
  ...extra,
});

type Seite = {
  k: OrgKontext;
  admin: Person;
  lehrkraft: Person;
  lernend: Person;
  mitgliedLernendId: string;
  teamId: string;
  teamKuerzel: string;
  teamMitgliedId: string;
  planId: string;
  eintragId: string;
  einladungId: string;
  domainId: string;
};

/** DNS-Attrappe: bestätigt jede Domain, deren Eintrag gesetzt wurde. */
function dns(): { abfrage: TxtAbfrage; setze: (name: string, wert: string) => void } {
  const eintraege = new Map<string, string[]>();
  return { abfrage: async (name) => eintraege.get(name) ?? [], setze: (name, wert) => eintraege.set(name, [wert]) };
}

async function beitreten(k: OrgKontext, admin: Person, p: Person, rolle: string, teamId?: string): Promise<void> {
  const e = await ladeEin(db, k, admin, { rolle, maxNutzungen: 1, team: teamId });
  assert.equal(e.ok, true, JSON.stringify(e));
  const ergebnis = await loeseEin(db, p, (e as { token: string }).token);
  assert.equal(ergebnis.ok, true, JSON.stringify(ergebnis));
}

/** Eine Organisation mit allem, was ein Angriff treffen kann. */
async function seite(praefix: 'a' | 'b', name: string, domain: string): Promise<Seite> {
  const zusatz = praefix === 'b' ? ` ${MARKE}` : '';
  const admin = person(`sub-${praefix}1`, `Admin${zusatz}`, { zweiFaktoren: true });
  const lehrkraft = person(`sub-${praefix}2`, `Lehrkraft${zusatz}`, { zweiFaktoren: true });
  const lernend = person(`sub-${praefix}3`, `Lernend${zusatz}`);

  const angelegt = await legeAn(db, admin, name, JETZT);
  assert.equal(angelegt.ok, true, JSON.stringify(angelegt));
  const k = (await kontext(db, admin.sub, (angelegt as { kuerzel: string }).kuerzel, JETZT))!;

  const t = await legeTeamAn(db, k, admin, `Team${zusatz}`);
  const teamKuerzel = (t as { kuerzel: string }).kuerzel;
  const teamId = (await team(db, k, admin, teamKuerzel))!.id;
  await beitreten(k, admin, lehrkraft, 'TEACHER');
  await beitreten(k, admin, lernend, 'LEARNER', teamId);

  assert.deepEqual(await legePlanAn(db, k, admin, teamId, `Plan${zusatz}`), { ok: true });
  const planId = (await planDesTeams(db, k, admin, teamId))!.id;
  const eintrag = { pfad: 'python', ziel: '3', alle: null, faellig: '' };
  assert.deepEqual(await fuegeEintragHinzu(db, k, admin, planId, eintrag, JETZT), { ok: true });
  assert.deepEqual(await fuegeEintragHinzu(db, k, admin, planId, { ...eintrag, pfad: 'sql' }, JETZT), { ok: true });
  const eintragId = (await planDesTeams(db, k, admin, teamId))!.eintraege[1]!.id;

  const offen = await ladeEin(db, k, admin, { rolle: 'LEARNER', maxNutzungen: 5 });
  assert.equal(offen.ok, true);
  const einladungId = (await uebersicht(db, k, admin, JETZT)).einladungen[0]!.id;

  const hinzu = await fuegeDomainHinzu(db, k, admin, domain);
  assert.equal(hinzu.ok, true, JSON.stringify(hinzu));
  const d = (await domainsVon(db, k, admin))[0]!;
  const attrappe = dns();
  attrappe.setze(d.txtName, d.txtWert);
  assert.equal((await pruefeDomainEintrag(db, k, admin, d.id, attrappe.abfrage, JETZT)).ok, true);

  const mitglieder = (await uebersicht(db, k, admin, JETZT)).mitglieder;
  const detail = (await team(db, k, admin, teamKuerzel))!;

  // Abrechnung ohne Zahlungsdienst: Zeilen, wie sie der Dienst schreibt.
  await db.offerRequest.create({
    data: { organizationId: k.organisationId, seats: 60, requestedBySub: admin.sub, requestedByName: admin.name },
  });
  await db.billingSubscription.create({
    data: {
      organizationId: k.organisationId,
      stripeSubscriptionId: `sub_${praefix}_test`,
      status: 'active',
      interval: 'month',
      quantity: 25,
      testMode: true,
    },
  });

  return {
    k,
    admin,
    lehrkraft,
    lernend,
    mitgliedLernendId: mitglieder.find((m) => m.name === lernend.name)!.id,
    teamId,
    teamKuerzel,
    teamMitgliedId: detail.personen[0]!.teamMitgliedId,
    planId,
    eintragId,
    einladungId,
    domainId: d.id,
  };
}

async function zweiOrganisationen(): Promise<{ a: Seite; b: Seite }> {
  const a = await seite('a', 'Alpha GmbH', 'alpha-firma.de');
  const b = await seite('b', `${MARKE} AG`, 'beta-geheim.de');
  return { a, b };
}

/** Alles, was zu einer Organisation gehört, Zeile für Zeile. */
async function stand(organisationId: string): Promise<string> {
  const wo = { organizationId: organisationId };
  const [org, mitglieder, einladungen, teams, teamMitglieder, plaene, eintraege, domains, protokollZeilen, angebote, abo] =
    await Promise.all([
      db.organization.findUniqueOrThrow({ where: { id: organisationId } }),
      db.membership.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.invitation.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.team.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.teamMembership.findMany({ where: { team: wo }, orderBy: { id: 'asc' } }),
      db.learningPlan.findMany({ where: { team: wo }, orderBy: { id: 'asc' } }),
      db.learningPlanItem.findMany({ where: { plan: { team: wo } }, orderBy: { id: 'asc' } }),
      db.organizationDomain.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.auditEntry.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.offerRequest.findMany({ where: wo, orderBy: { id: 'asc' } }),
      db.billingSubscription.findMany({ where: wo }),
    ]);
  return JSON.stringify({
    org,
    mitglieder,
    einladungen,
    teams,
    teamMitglieder,
    plaene,
    eintraege,
    domains,
    protokollZeilen,
    angebote,
    abo,
  });
}

/** Kennungen und Namen, die in keiner Antwort an Organisation A vorkommen dürfen. */
async function spurenVon(b: Seite): Promise<string[]> {
  const wo = { organizationId: b.k.organisationId };
  const [mitglieder, einladungen, teams, teamMitglieder, eintraege, domains] = await Promise.all([
    db.membership.findMany({ where: wo, select: { id: true, sub: true } }),
    db.invitation.findMany({ where: wo, select: { id: true } }),
    db.team.findMany({ where: wo, select: { id: true } }),
    db.teamMembership.findMany({ where: { team: wo }, select: { id: true } }),
    db.learningPlanItem.findMany({ where: { plan: { team: wo } }, select: { id: true } }),
    db.organizationDomain.findMany({ where: wo, select: { id: true, domain: true } }),
  ]);
  return [
    MARKE,
    b.k.organisationId,
    b.k.kuerzel,
    b.planId,
    ...mitglieder.flatMap((m) => [m.id, m.sub]),
    ...einladungen.map((e) => e.id),
    ...teams.map((t) => t.id),
    ...teamMitglieder.map((t) => t.id),
    ...eintraege.map((e) => e.id),
    ...domains.flatMap((d) => [d.id, d.domain]),
  ];
}

function ohneSpuren(name: string, wert: unknown, spuren: readonly string[]): void {
  const text = JSON.stringify(wert) ?? '';
  for (const spur of spuren) {
    assert.ok(!text.includes(spur), `${name} verrät „${spur}“ aus der fremden Organisation: ${text}`);
  }
}

/**
 * Abgewiesen heißt: „nicht gefunden“ als Fehler, oder ein Ergebnis ohne
 * Erfolg (`null`, `{ ok: false }`). „Verboten“ zählt nicht – die angreifende
 * Person hat in ihrer Organisation alle Rechte, die Abweisung muss also aus
 * der Zugehörigkeit kommen.
 */
async function abgewiesen(name: string, aufruf: () => Promise<unknown>): Promise<void> {
  let ergebnis: unknown;
  try {
    ergebnis = await aufruf();
  } catch (fehler) {
    assert.ok(
      fehler instanceof OrganisationsFehler && fehler.code === 'nicht-gefunden',
      `${name}: erwartet „nicht gefunden“, bekommen ${String(fehler)}`,
    );
    return;
  }
  const ohneErfolg =
    ergebnis === null || (typeof ergebnis === 'object' && (ergebnis as { ok?: unknown }).ok === false);
  assert.ok(ohneErfolg, `${name}: wurde nicht abgewiesen, Ergebnis ${JSON.stringify(ergebnis)}`);
}

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
});
after(async () => db.$disconnect());

test('kein Kontext ohne Mitgliedschaft: weder über das Kürzel noch für Fremde', async () => {
  const { a, b } = await zweiOrganisationen();
  assert.equal(await kontext(db, a.admin.sub, b.k.kuerzel, JETZT), null);
  assert.equal(await kontext(db, 'sub-fremd', a.k.kuerzel, JETZT), null);
  assert.equal(await kontext(db, a.admin.sub, `${a.k.kuerzel}-x`, JETZT), null);
  assert.deepEqual(
    (await organisationenVon(db, a.admin.sub)).map((o) => o.kuerzel),
    [a.k.kuerzel],
  );
  const verlassen = await verlasse(db, a.admin, b.k.kuerzel);
  assert.equal(verlassen.ok, false);
});

test('jeder schreibende Weg mit Kennungen der fremden Organisation wird abgewiesen, und sie bleibt unverändert', async () => {
  const { a, b } = await zweiOrganisationen();
  const vorher = await stand(b.k.organisationId);
  const vorherA = await stand(a.k.organisationId);
  const { k, admin } = a;

  const angriffe: Array<[string, () => Promise<unknown>]> = [
    ['Einladung zurückziehen', () => widerrufe(db, k, admin, b.einladungId)],
    ['Rolle ändern', () => aendereRolle(db, k, admin, b.mitgliedLernendId, 'ADMIN')],
    ['Mitglied entfernen', () => entferne(db, k, admin, b.mitgliedLernendId)],
    ['Einladung in fremdes Team', () => ladeEin(db, k, admin, { rolle: 'LEARNER', maxNutzungen: 1, team: b.teamId })],
    ['fremdes Mitglied ins eigene Team', () => fuegeHinzu(db, k, admin, a.teamId, b.mitgliedLernendId)],
    ['eigenes Mitglied ins fremde Team', () => fuegeHinzu(db, k, admin, b.teamId, a.mitgliedLernendId)],
    ['aus fremdem Team nehmen', () => entferneAusTeam(db, k, admin, b.teamMitgliedId)],
    ['fremdes Team archivieren', () => archiviereTeam(db, k, admin, b.teamId, true)],
    ['Lernplan für fremdes Team', () => legePlanAn(db, k, admin, b.teamId, 'Übernahme')],
    [
      'Eintrag in fremden Plan',
      () => fuegeEintragHinzu(db, k, admin, b.planId, { pfad: 'ai', ziel: '1', alle: null, faellig: '' }, JETZT),
    ],
    ['fremden Eintrag entfernen', () => entferneEintrag(db, k, admin, b.eintragId)],
    ['fremden Eintrag verschieben', () => verschiebeEintrag(db, k, admin, b.eintragId, 'hoch')],
    ['fremden Plan löschen', () => loeschePlan(db, k, admin, b.planId)],
    ['fremde Domain prüfen', () => pruefeDomainEintrag(db, k, admin, b.domainId, async () => [], JETZT)],
    ['fremden Domain-Beitritt schalten', () => schalteDomainBeitritt(db, k, admin, b.domainId, false)],
    ['fremde Domain entfernen', () => entferneDomain(db, k, admin, b.domainId)],
    // Personengebunden: Die Freigabe gehört der Person, nicht der Organisation.
    ['fremde Freigabe setzen', () => setzeFreigabe(db, admin, b.teamMitgliedId, true, JETZT)],
    ['fremde Freigabe als dortige Lehrkraft', () => setzeFreigabe(db, b.lehrkraft, b.teamMitgliedId, true, JETZT)],
  ];
  for (const [name, aufruf] of angriffe) await abgewiesen(name, aufruf);

  assert.equal(await stand(b.k.organisationId), vorher, 'Organisation B hat sich verändert');
  assert.equal(await stand(a.k.organisationId), vorherA, 'auch die eigene Organisation hat sich verändert');
});

test('lesende Wege mit Kennungen der fremden Organisation finden nichts', async () => {
  const { a, b } = await zweiOrganisationen();
  const { k, admin } = a;
  await abgewiesen('fremdes Team über sein Kürzel', () => team(db, k, admin, b.teamKuerzel));
  await abgewiesen('Plan des fremden Teams', () => planDesTeams(db, k, admin, b.teamId));

  const anfragen: string[] = [];
  const stand_ = await teamStand(db, k, admin, b.teamId, {
    adressen: { python: 'https://python.test', sql: 'https://sql.test', ai: 'https://ai.test' },
    token: async () => 'token',
    fetchImpl: async (ziel) => {
      anfragen.push(ziel);
      return new Response('{}', { status: 500 });
    },
  });
  assert.equal(stand_, null);
  assert.deepEqual(anfragen, [], 'für ein fremdes Team darf keine App gefragt werden');
});

test('nichts aus der fremden Organisation erscheint auf den eigenen Seiten', async () => {
  const { a, b } = await zweiOrganisationen();
  const spuren = await spurenVon(b);
  const { k, admin } = a;
  const lernend = (await kontext(db, a.lernend.sub, k.kuerzel, JETZT))!;

  const anfragen: string[] = [];
  const eigenerStand = await teamStand(db, k, admin, a.teamId, {
    adressen: { python: 'https://python.test', sql: 'https://sql.test', ai: 'https://ai.test' },
    token: async () => 'token',
    fetchImpl: async (_ziel, init) => {
      anfragen.push(String(init.body ?? ''));
      return new Response('{}', { status: 500 });
    },
  });
  assert.ok(eigenerStand);
  assert.ok(anfragen.length > 0, 'die Apps werden für das eigene Team gefragt');

  const seiten: Array<[string, unknown]> = [
    ['Übersicht', await uebersicht(db, k, admin, JETZT)],
    ['Teams', await teamsVon(db, k, admin)],
    ['Teamseite', await team(db, k, admin, a.teamKuerzel)],
    ['Lernplan', await planDesTeams(db, k, admin, a.teamId)],
    ['Teamstand', eigenerStand],
    ['Anfragen an die Apps', anfragen],
    ['Prüfprotokoll', await protokoll(db, k, admin)],
    ['Domains', await domainsVon(db, k, admin)],
    ['Abo', await aboUebersicht(db, k, admin)],
    ['Angebotsanfrage', await offeneAnfrage(db, k, admin)],
    ['eigene Organisationen', await organisationenVon(db, admin.sub)],
    ['eigene Teams', await eigeneTeams(db, lernend, a.lernend)],
    ['eigene Lernpläne', await eigeneLernplaene(db, lernend, a.lernend)],
  ];
  for (const [name, wert] of seiten) ohneSpuren(name, wert, spuren);
});

test('Rechte gelten je Organisation: Admin in der einen, Lernend in der anderen', async () => {
  const { a, b } = await zweiOrganisationen();
  // Die Admin-Person von B tritt A als Lernende bei.
  await beitreten(a.k, a.admin, b.admin, 'LEARNER');
  const inA = (await kontext(db, b.admin.sub, a.k.kuerzel, JETZT))!;
  const inB = (await kontext(db, b.admin.sub, b.k.kuerzel, JETZT))!;
  assert.equal(inA.rolle, 'LEARNER');
  assert.equal(inB.rolle, 'ADMIN');

  const vorherA = await stand(a.k.organisationId);
  await assert.rejects(uebersicht(db, inA, b.admin, JETZT), (f) => f instanceof OrganisationsFehler && f.code === 'verboten');
  await assert.rejects(protokoll(db, inA, b.admin), (f) => f instanceof OrganisationsFehler && f.code === 'verboten');
  await assert.rejects(benenneUm(db, inA, b.admin, 'Übernommen'), (f) => f instanceof OrganisationsFehler && f.code === 'verboten');
  // Mit dem Kontext von B auf Kennungen von A: nicht gefunden.
  await abgewiesen('Rolle in A über den Kontext von B', () => aendereRolle(db, inB, b.admin, a.mitgliedLernendId, 'ADMIN'));
  await abgewiesen('Domain von A über den Kontext von B', () => entferneDomain(db, inB, b.admin, a.domainId));
  // Ohne Kennung: Die Abrechnung findet ihre Zeilen allein über den Kontext.
  // Zurückgezogen wird die Anfrage von B, die von A bleibt offen.
  assert.deepEqual(await zieheAnfrageZurueck(db, inB, b.admin, null), { ok: true });
  assert.equal(await offeneAnfrage(db, inB, b.admin), null);
  assert.equal(await stand(a.k.organisationId), vorherA);
});
