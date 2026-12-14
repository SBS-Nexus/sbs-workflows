import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import {
  aendereRolle,
  beendeMitgliedschaften,
  benenneUm,
  entferne,
  hashToken,
  kontext,
  ladeEin,
  legeAn,
  LERNPFADE_KONTO,
  loeseEin,
  verlasse,
  type OrgKontext,
} from './dienst.ts';
import { domainsVon, fuegeDomainHinzu, pruefeDomainEintrag, treteUeberDomainBei } from './domains.ts';
import { PRUEFPFLICHTIGE_AKTIONEN, PRUEFPFLICHTIGE_VORGAENGE, type PruefpflichtigeAktion } from './pruefpflicht.ts';

/**
 * E07b (`ENT-B06`): Jeder Weg aus dem Verzeichnis der prüfpflichtigen
 * Vorgänge schreibt genau seinen Eintrag ins Prüfprotokoll, mit Organisation,
 * handelnder Person und Ziel. Braucht `TEST_DATABASE_URL` mit angewandten
 * Migrationen; leert die Tabellen vor jedem Test.
 */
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
const LENA = person(2, { name: 'Lena Lernend', email: 'lena@firma.de' });

async function organisation(): Promise<OrgKontext> {
  const a = await legeAn(db, ADA, 'Muster GmbH');
  assert.equal(a.ok, true, JSON.stringify(a));
  return (await kontext(db, ADA.sub, (a as { kuerzel: string }).kuerzel))!;
}

/** Eine Einladung für Lernende, noch nicht eingelöst. */
async function einladung(k: OrgKontext): Promise<{ token: string; id: string }> {
  const e = await ladeEin(db, k, ADA, { rolle: 'LEARNER', maxNutzungen: 1 });
  assert.equal(e.ok, true, JSON.stringify(e));
  const token = (e as { token: string }).token;
  return { token, id: (await db.invitation.findFirstOrThrow({ where: { tokenHash: hashToken(token) } })).id };
}

async function loeseFuerLenaEin(token: string): Promise<void> {
  const beitritt = await loeseEin(db, LENA, token);
  assert.equal(beitritt.ok, true, JSON.stringify(beitritt));
}

/** Lena tritt per Einladung bei. */
async function eingeladen(k: OrgKontext): Promise<void> {
  await loeseFuerLenaEin((await einladung(k)).token);
}

async function mitgliedschaft(k: OrgKontext, p: Person): Promise<string> {
  return (await db.membership.findFirstOrThrow({ where: { organizationId: k.organisationId, sub: p.sub } })).id;
}

async function bestaetigteDomain(k: OrgKontext): Promise<string> {
  const h = await fuegeDomainHinzu(db, k, ADA, 'firma.de');
  assert.equal(h.ok, true, JSON.stringify(h));
  const eintrag = (await domainsVon(db, k, ADA)).find((d) => d.domain === 'firma.de')!;
  const p = await pruefeDomainEintrag(db, k, ADA, eintrag.id, async (name) =>
    name === eintrag.txtName ? [eintrag.txtWert] : [],
  );
  assert.equal(p.ok, true, JSON.stringify(p));
  return eintrag.id;
}

type Erwartet = { organisationId: string; akteur: Person; zielTyp: string; zielId: string };
type Vorbereitet = { k: OrgKontext; domainId?: string; einladung?: { token: string; id: string } };

/** Organisation, in die Lena schon per Einladung eingetreten ist. */
async function mitLena(): Promise<Vorbereitet> {
  const k = await organisation();
  await eingeladen(k);
  return { k };
}

/**
 * Ein Weg je Aktion des Verzeichnisses. `vorbereiten` läuft vor der Messung
 * und darf selbst protokollieren (etwa die Einladung); gezählt wird nur, was
 * `ausfuehren` schreibt.
 */
const WEGE: Record<
  PruefpflichtigeAktion,
  { vorbereiten: () => Promise<Vorbereitet | null>; ausfuehren: (v: Vorbereitet | null) => Promise<Erwartet> }
> = {
  'organization.created': {
    vorbereiten: async () => null,
    ausfuehren: async () => {
      const k = await organisation();
      return { organisationId: k.organisationId, akteur: ADA, zielTyp: 'organization', zielId: k.organisationId };
    },
  },
  'organization.renamed': {
    vorbereiten: async () => ({ k: await organisation() }),
    ausfuehren: async (v) => {
      const { k } = v!;
      assert.deepEqual(await benenneUm(db, k, ADA, 'Muster & Söhne GmbH'), { ok: true });
      return { organisationId: k.organisationId, akteur: ADA, zielTyp: 'organization', zielId: k.organisationId };
    },
  },
  'invitation.accepted': {
    vorbereiten: async () => {
      const k = await organisation();
      return { k, einladung: await einladung(k) };
    },
    ausfuehren: async (v) => {
      const { k, einladung: e } = v!;
      await loeseFuerLenaEin(e!.token);
      return { organisationId: k.organisationId, akteur: LENA, zielTyp: 'invitation', zielId: e!.id };
    },
  },
  'member.joined_by_domain': {
    vorbereiten: async () => {
      const k = await organisation();
      return { k, domainId: await bestaetigteDomain(k) };
    },
    ausfuehren: async (v) => {
      const { k, domainId } = v!;
      assert.deepEqual(await treteUeberDomainBei(db, LENA, domainId!), { ok: true, kuerzel: k.kuerzel });
      return { organisationId: k.organisationId, akteur: LENA, zielTyp: 'domain', zielId: domainId! };
    },
  },
  'membership.removed': {
    vorbereiten: mitLena,
    ausfuehren: async (v) => {
      const { k } = v!;
      const id = await mitgliedschaft(k, LENA);
      assert.deepEqual(await entferne(db, k, ADA, id), { ok: true });
      return { organisationId: k.organisationId, akteur: ADA, zielTyp: 'membership', zielId: id };
    },
  },
  'membership.left': {
    vorbereiten: mitLena,
    ausfuehren: async (v) => {
      const { k } = v!;
      const id = await mitgliedschaft(k, LENA);
      assert.deepEqual(await verlasse(db, LENA, k.kuerzel), { ok: true });
      return { organisationId: k.organisationId, akteur: LENA, zielTyp: 'membership', zielId: id };
    },
  },
  'membership.account-deleted': {
    vorbereiten: mitLena,
    ausfuehren: async (v) => {
      const { k } = v!;
      const id = await mitgliedschaft(k, LENA);
      assert.deepEqual(await beendeMitgliedschaften(db, LENA.sub), { beendet: 1, ohneAdmin: [], fehler: [] });
      return { organisationId: k.organisationId, akteur: LERNPFADE_KONTO, zielTyp: 'membership', zielId: id };
    },
  },
  'membership.role-changed': {
    vorbereiten: mitLena,
    ausfuehren: async (v) => {
      const { k } = v!;
      const id = await mitgliedschaft(k, LENA);
      assert.deepEqual(await aendereRolle(db, k, ADA, id, 'TEACHER'), { ok: true });
      return { organisationId: k.organisationId, akteur: ADA, zielTyp: 'membership', zielId: id };
    },
  },
};

async function eintragsKennungen(): Promise<Set<string>> {
  return new Set((await db.auditEntry.findMany({ select: { id: true } })).map((e) => e.id));
}

before(async () => {
  await db.$connect();
});
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
});
after(async () => {
  await db.$disconnect();
});

test('Verzeichnis: jeder Vorgang hat mindestens einen Weg, jede Aktion steht genau einmal darin', () => {
  for (const [vorgang, aktionen] of Object.entries(PRUEFPFLICHTIGE_VORGAENGE)) {
    assert.ok(aktionen.length > 0, `${vorgang} ohne Aktion`);
  }
  assert.equal(new Set(PRUEFPFLICHTIGE_AKTIONEN).size, PRUEFPFLICHTIGE_AKTIONEN.length, 'Aktion doppelt');
  assert.deepEqual(
    Object.keys(WEGE).sort(),
    [...PRUEFPFLICHTIGE_AKTIONEN].sort(),
    'Jede Aktion des Verzeichnisses braucht hier einen Weg und umgekehrt',
  );
});

for (const aktion of PRUEFPFLICHTIGE_AKTIONEN) {
  test(`${aktion}: der Vorgang schreibt genau seinen Eintrag`, async () => {
    const weg = WEGE[aktion];
    const v = await weg.vorbereiten();
    const vorher = await eintragsKennungen();

    const erwartet = await weg.ausfuehren(v);

    const neu = await db.auditEntry.findMany({ where: { id: { notIn: [...vorher] } } });
    assert.equal(neu.length, 1, `genau ein neuer Eintrag, nicht ${neu.map((e) => e.action).join(', ') || 'keiner'}`);
    const e = neu[0]!;
    assert.equal(e.action, aktion);
    assert.equal(e.organizationId, erwartet.organisationId);
    assert.equal(e.actorSub, erwartet.akteur.sub);
    assert.equal(e.actorName, erwartet.akteur.name);
    assert.equal(e.targetType, erwartet.zielTyp);
    assert.equal(e.targetId, erwartet.zielId);
    assert.ok(e.summary.includes(erwartet.akteur.name), `Satz nennt die handelnde Person: ${e.summary}`);
  });
}

test('abgewiesene Vorgänge schreiben nichts', async () => {
  const k = await organisation();
  await eingeladen(k);
  const vorher = await eintragsKennungen();
  const ada = await mitgliedschaft(k, ADA);

  const letzterAdmin = await aendereRolle(db, k, ADA, ada, 'LEARNER');
  assert.equal(letzterAdmin.ok, false, 'die einzige Admin-Person bleibt Admin');
  assert.equal((await benenneUm(db, k, ADA, ' ')).ok, false, 'leerer Name');
  assert.deepEqual(await aendereRolle(db, k, ADA, await mitgliedschaft(k, LENA), 'LEARNER'), { ok: true });
  assert.deepEqual(await benenneUm(db, k, ADA, 'Muster GmbH'), { ok: true }, 'gleicher Name ist kein Vorgang');

  assert.deepEqual(await eintragsKennungen(), vorher);
});
