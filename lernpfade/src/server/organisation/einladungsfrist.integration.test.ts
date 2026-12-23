import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { einladungsende, type Person } from '../../domain/organisation/regeln.ts';
import {
  einladungVorschau,
  hashToken,
  kontext,
  ladeEin,
  legeAn,
  loeseEin,
  sperre,
  uebersicht,
  widerrufe,
  type OrgKontext,
} from './dienst.ts';
import {
  alteEinladungenLoeschen,
  einladungsGrenze,
  einladungsLauf,
  erledigteAdressenLoeschen,
} from './einladungsfrist.ts';

/**
 * Frist der Einladungen gegen echtes Postgres: Die Adresse fällt weg, sobald
 * die Einladung erledigt ist, die Einladung 30 Tage nach ihrem Ablauf; offene
 * bleiben unberührt. Braucht `TEST_DATABASE_URL` mit angewandten Migrationen;
 * leert die Tabellen vor jedem Test.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const STUNDE_MS = 60 * 60 * 1000;
const TAG_MS = 24 * STUNDE_MS;
const JETZT = new Date();
const inTagen = (n: number) => new Date(JETZT.getTime() + n * TAG_MS);

const person = (n: number, extra: Partial<Person> = {}): Person => ({
  sub: `sub-${n}`,
  name: `Person ${n}`,
  email: `person${n}@firma.de`,
  emailBestaetigt: true,
  zweiFaktoren: false,
  ...extra,
});
const ADA = person(1, { name: 'Ada Admin', zweiFaktoren: true });
const BEA = person(2);
const EVE = person(9, { email: 'eve@woanders.de' });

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

async function organisation(name: string): Promise<OrgKontext> {
  const angelegt = await legeAn(db, ADA, name);
  assert.equal(angelegt.ok, true);
  return (await kontext(db, ADA.sub, (angelegt as { kuerzel: string }).kuerzel))!;
}

/** Einladung über den Dienst; mit `email` gebunden, sonst ein offener Link. */
async function einladung(k: OrgKontext, email?: string, maxNutzungen = 1): Promise<{ token: string; id: string }> {
  const e = await ladeEin(db, k, ADA, { rolle: 'LEARNER', maxNutzungen, email }, JETZT);
  assert.equal(e.ok, true, JSON.stringify(e));
  const { token } = e as { token: string };
  return { token, id: (await db.invitation.findUniqueOrThrow({ where: { tokenHash: hashToken(token) } })).id };
}

const zeile = (id: string) => db.invitation.findUnique({ where: { id } });
const laeuftAb = (id: string, expiresAt: Date) => db.invitation.update({ where: { id }, data: { expiresAt } });
const lauf = (jetzt: Date) => einladungsLauf(db, () => jetzt)();

test('die Adresse fällt weg, sobald eine Einladung erledigt ist; offene bleiben unverändert', async () => {
  const a = await organisation('Alpha GmbH');
  const b = await organisation('Beta GmbH');

  const eingeloest = await einladung(a, BEA.email!);
  assert.equal((await loeseEin(db, BEA, eingeloest.token, JETZT)).ok, true);
  const zurueckgezogen = await einladung(b, 'carla@firma.de');
  await widerrufe(db, b, ADA, zurueckgezogen.id);
  const abgelaufen = await einladung(a, 'dora@firma.de');
  await laeuftAb(abgelaufen.id, inTagen(-1));

  const offenGebunden = await einladung(b, 'emil@firma.de');
  const offenerLink = await einladung(a, undefined, 5);
  assert.equal((await loeseEin(db, person(3), offenerLink.token, JETZT)).ok, true);
  const offeneVorher = [await zeile(offenGebunden.id), await zeile(offenerLink.id)];
  const protokollVorher = await db.auditEntry.count();

  await lauf(JETZT);

  for (const { id } of [eingeloest, zurueckgezogen, abgelaufen]) {
    const e = await zeile(id);
    assert.ok(e, 'die Einladung selbst bleibt vorerst');
    assert.equal(e.email, null);
  }
  assert.deepEqual([await zeile(offenGebunden.id), await zeile(offenerLink.id)], offeneVorher);
  assert.equal((await uebersicht(db, b, ADA, JETZT)).einladungen[0]!.email, 'emil@firma.de');
  assert.equal(await db.membership.count(), 4, 'Mitgliedschaften bleiben');
  assert.equal(await db.auditEntry.count(), protokollVorher, 'Einträge im Prüfprotokoll bleiben');

  // Die offene gebundene gilt weiter nur für ihre Adresse.
  assert.deepEqual(await loeseEin(db, EVE, offenGebunden.token, JETZT), { ok: false, grund: 'adresse-falsch' });
  const emil = person(5, { email: 'emil@firma.de' });
  assert.equal((await loeseEin(db, emil, offenGebunden.token, JETZT)).ok, true);
});

test('ohne Adresse nimmt eine erledigte Einladung niemanden auf und sagt, warum', async () => {
  const k = await organisation('Alpha GmbH');
  const eingeloest = await einladung(k, BEA.email!);
  await loeseEin(db, BEA, eingeloest.token, JETZT);
  const zurueckgezogen = await einladung(k, 'carla@firma.de');
  await widerrufe(db, k, ADA, zurueckgezogen.id);
  const abgelaufen = await einladung(k, 'dora@firma.de');
  await laeuftAb(abgelaufen.id, inTagen(-1));
  await lauf(JETZT);
  assert.equal(await db.invitation.count({ where: { email: { not: null } } }), 0);

  for (const [e, grund] of [
    [eingeloest, 'aufgebraucht'],
    [zurueckgezogen, 'widerrufen'],
    [abgelaufen, 'abgelaufen'],
  ] as const) {
    assert.deepEqual(await loeseEin(db, EVE, e.token, JETZT), { ok: false, grund });
    const vorschau = await einladungVorschau(db, e.token, JETZT);
    assert.equal(vorschau?.ende, grund);
    assert.equal(vorschau?.organisation, 'Alpha GmbH');
  }
  assert.equal(await db.membership.count({ where: { sub: EVE.sub } }), 0);
});

test('die Bedingung in der Datenbank entspricht einladungsende, mit Abstand nach dem Ablauf', async () => {
  const k = await organisation('Alpha GmbH');
  const erwartet: Record<string, boolean> = {};
  let n = 0;
  for (const revokedAt of [null, JETZT]) {
    for (const uses of [0, 1]) {
      for (const expiresAt of [inTagen(1), inTagen(-1)]) {
        const e = await db.invitation.create({
          data: {
            organizationId: k.organisationId,
            tokenHash: `hash-${n}`,
            email: `fall${n++}@firma.de`,
            maxUses: 1,
            uses,
            revokedAt,
            expiresAt,
            createdBySub: ADA.sub,
          },
        });
        const ende = einladungsende(
          { widerrufen: revokedAt !== null, gueltigBis: expiresAt, nutzungen: uses, maxNutzungen: 1 },
          JETZT,
        );
        erwartet[e.id] = ende !== null;
      }
    }
  }

  const { count } = await erledigteAdressenLoeschen(db, JETZT);

  assert.equal(count, 7, 'nur die eine offene behält ihre Adresse');
  const ist = Object.fromEntries((await db.invitation.findMany()).map((e) => [e.id, e.email === null]));
  assert.deepEqual(ist, erwartet);
});

test('kurz nach dem Ablauf bleibt die Adresse noch, damit niemand sie beim Einlösen umgeht', async () => {
  const k = await organisation('Alpha GmbH');
  // Feste Zeiten statt der Konstante: Ein Abstand von 0 soll hier auffallen.
  const vorEinerStunde = new Date(JETZT.getTime() - STUNDE_MS);
  const eben = await einladung(k, 'dora@firma.de');
  await laeuftAb(eben.id, new Date(vorEinerStunde.getTime() + 1));
  const genau = await einladung(k, 'emil@firma.de');
  await laeuftAb(genau.id, vorEinerStunde);

  await erledigteAdressenLoeschen(db, JETZT);

  assert.equal((await zeile(eben.id))!.email, 'dora@firma.de');
  assert.equal((await zeile(genau.id))!.email, null);
  // Eine Einlösung, die kurz vor dem Ablauf begann, vergleicht weiterhin die Adresse.
  assert.deepEqual(await loeseEin(db, EVE, eben.token, vorEinerStunde), { ok: false, grund: 'adresse-falsch' });
});

test('30 Tage nach dem Ablauf ist jede erledigte Einladung ganz weg, offene bleiben', async () => {
  const a = await organisation('Alpha GmbH');
  const b = await organisation('Beta GmbH');
  const grenze = einladungsGrenze(JETZT);
  assert.deepEqual(grenze, inTagen(-30));

  const eingeloest = await einladung(a, BEA.email!);
  await loeseEin(db, BEA, eingeloest.token, JETZT);
  const zurueckgezogen = await einladung(b, 'carla@firma.de');
  await widerrufe(db, b, ADA, zurueckgezogen.id);
  const abgelaufen = await einladung(b, 'dora@firma.de');
  const anDerGrenze = await einladung(a, 'emil@firma.de');
  const offen = await einladung(a, 'frida@firma.de');
  for (const { id } of [eingeloest, zurueckgezogen, abgelaufen]) await laeuftAb(id, new Date(grenze.getTime() - 1));
  await laeuftAb(anDerGrenze.id, grenze);
  const offenVorher = await zeile(offen.id);

  const { count } = await alteEinladungenLoeschen(db, JETZT);

  assert.equal(count, 3);
  const rest = await db.invitation.findMany({ select: { id: true } });
  assert.deepEqual(rest.map((e) => e.id).sort(), [anDerGrenze.id, offen.id].sort());
  assert.deepEqual(await zeile(offen.id), offenVorher);
  assert.equal(await db.organization.count(), 2, 'Organisationen bleiben');
  assert.equal(await db.membership.count(), 3, 'Wer beigetreten ist, bleibt Mitglied');

  // Ein so alter Link ist unbekannt, ohne Fehler.
  assert.equal(await einladungVorschau(db, eingeloest.token, JETZT), null);
  assert.deepEqual(await loeseEin(db, EVE, eingeloest.token, JETZT), { ok: false, grund: 'ungueltig' });
});

test('eine gebundene Einladung über ihre ganze Zeit: spätestens 44 Tage nach dem Erstellen ist sie weg', async () => {
  const k = await organisation('Alpha GmbH');
  const { id } = await einladung(k, 'dora@firma.de');

  await lauf(inTagen(13.9));
  assert.equal((await zeile(id))!.email, 'dora@firma.de', 'offen: unberührt');
  await lauf(inTagen(14.1));
  assert.equal((await zeile(id))!.email, null, 'abgelaufen: ohne Adresse');
  await lauf(inTagen(43.9));
  assert.ok(await zeile(id));
  await lauf(inTagen(44.1));
  assert.equal(await zeile(id), null);
});

test('löscht der Lauf eine alte Einladung, während jemand sie einlöst, ist der Link ungültig', async () => {
  const k = await organisation('Alpha GmbH');
  const alt = await einladung(k, 'dora@firma.de');
  await laeuftAb(alt.id, inTagen(-31));

  let freigeben = () => {};
  const bisFreigabe = new Promise<void>((weiter) => (freigeben = weiter));
  let gesperrt = () => {};
  const istGesperrt = new Promise<void>((weiter) => (gesperrt = weiter));
  const halten = db.$transaction(async (tx) => {
    await sperre(tx, k.organisationId);
    gesperrt();
    await bisFreigabe;
  });
  await istGesperrt;
  const einloesen = loeseEin(db, EVE, alt.token, JETZT);
  // Warten, bis das Einlösen wirklich an der Sperre steht.
  for (let i = 0; ; i++) {
    const [{ wartend }] = await db.$queryRaw<[{ wartend: bigint }]>`
      SELECT count(*) AS wartend FROM pg_locks l JOIN pg_stat_activity a USING (pid)
      WHERE NOT l.granted AND a.datname = current_database()`;
    if (wartend > 0n) break;
    assert.ok(i < 100, 'das Einlösen wartet nicht auf die Sperre');
    await new Promise((weiter) => setTimeout(weiter, 20));
  }
  await alteEinladungenLoeschen(db, JETZT);
  freigeben();
  await halten;

  assert.deepEqual(await einloesen, { ok: false, grund: 'ungueltig' });
});

test('der Lauf protokolliert nur Anzahlen und ist wiederholbar', async () => {
  const k = await organisation('Alpha GmbH');
  const alt = await einladung(k, 'dora@firma.de');
  await laeuftAb(alt.id, inTagen(-31));
  for (const name of ['emil', 'frida']) {
    const e = await einladung(k, `${name}@firma.de`);
    await widerrufe(db, k, ADA, e.id);
  }

  await lauf(JETZT);
  await lauf(JETZT);

  assert.deepEqual(
    zeilen.map((z) => JSON.parse(z)),
    [
      { level: 'info', message: 'Erledigte Einladungen aufgeräumt', bereich: 'organisation', einladungen: 1, adressen: 2 },
      { level: 'info', message: 'Erledigte Einladungen aufgeräumt', bereich: 'organisation', einladungen: 0, adressen: 0 },
    ],
  );
});
