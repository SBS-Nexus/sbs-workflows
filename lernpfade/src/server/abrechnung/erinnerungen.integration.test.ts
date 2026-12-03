import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { aktualisiereAnzeigename, legeAn } from '../organisation/dienst.ts';
import type { Mail, MailVersand, VersandErgebnis } from '../mail/versand.ts';
import { testphaseLauf } from './erinnerungen.ts';

/** E7.3b gegen echtes Postgres, mit verschobener Uhr und nachgebautem Versand. */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const ADA: Person = {
  sub: 'sub-1',
  name: 'Ada Admin',
  email: 'ada@firma.de',
  emailBestaetigt: true,
  zweiFaktoren: true,
};
const TAG = 24 * 60 * 60 * 1000;
const angelegt = new Date('2026-12-01T10:00:00Z');
const ende = new Date('2026-12-31T10:00:00Z');
const BASIS = 'https://www.lernpfade.test';

function versand(antwort: VersandErgebnis = { ok: true }): MailVersand & { mails: Mail[] } {
  const mails: Mail[] = [];
  return {
    mails,
    async senden(mail) {
      mails.push(mail);
      return antwort;
    },
  };
}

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

test('Admin-Adresse: beim Anlegen gespeichert, bei Lernenden nie', async () => {
  const kuerzel = await organisation();
  const m = await db.membership.findFirstOrThrow({ where: { organization: { slug: kuerzel } } });
  assert.equal(m.email, 'ada@firma.de');
  // Neue bestätigte Adresse wird beim nächsten Besuch übernommen.
  await aktualisiereAnzeigename(db, { ...ADA, email: 'ada.neu@firma.de' });
  assert.equal((await db.membership.findUniqueOrThrow({ where: { id: m.id } })).email, 'ada.neu@firma.de');
  // Unbestätigte Adressen nicht.
  await aktualisiereAnzeigename(db, { ...ADA, email: 'falsch@firma.de', emailBestaetigt: false });
  assert.equal((await db.membership.findUniqueOrThrow({ where: { id: m.id } })).email, 'ada.neu@firma.de');
});

test('7 Tage und 1 Tag vorher je genau eine Mail mit dem freigegebenen Text', async () => {
  const kuerzel = await organisation();
  const v = versand();
  assert.deepEqual(await testphaseLauf(db, v, BASIS, new Date(ende.getTime() - 8 * TAG)), {
    beendet: 0,
    erinnert: 0,
    fehlgeschlagen: 0,
    ohneAdresse: 0,
    versandAus: false,
  });
  assert.equal(v.mails.length, 0, '8 Tage vorher noch nichts');

  const siebenVorher = new Date(ende.getTime() - 7 * TAG + 60_000);
  assert.equal((await testphaseLauf(db, v, BASIS, siebenVorher)).erinnert, 1);
  assert.equal((await testphaseLauf(db, v, BASIS, new Date(siebenVorher.getTime() + 3600_000))).erinnert, 0, 'stündlich, aber einmal');
  assert.equal(v.mails.length, 1);
  assert.equal(v.mails[0]?.an, 'ada@firma.de');
  assert.equal(v.mails[0]?.betreff, 'Eure Testphase bei Lernpfade endet am 31. Dezember 2026');
  assert.ok(v.mails[0]?.text.includes(`${BASIS}/organisation/${kuerzel}#org-abo`));

  const vortag = new Date(ende.getTime() - TAG + 60_000);
  assert.equal((await testphaseLauf(db, v, BASIS, vortag)).erinnert, 1);
  assert.equal(v.mails[1]?.betreff, 'Eure Testphase bei Lernpfade endet morgen');
  assert.deepEqual(
    (await aktionen(kuerzel)).filter((a) => a.startsWith('trial.reminder')),
    ['trial.reminder.7', 'trial.reminder.1'],
  );
  const eintrag = await db.auditEntry.findFirstOrThrow({ where: { action: 'trial.reminder.1' } });
  assert.equal(eintrag.summary, 'Die Erinnerung, dass die Testphase morgen endet, ging an 1 Admin.');
  assert.ok(!eintrag.summary.includes('@'), 'keine Adresse im Protokoll');
});

test('Versand abgelehnt: nichts vermerkt, nächster Lauf versucht es erneut', async () => {
  const kuerzel = await organisation();
  const siebenVorher = new Date(ende.getTime() - 7 * TAG + 60_000);
  const kaputt = versand({ ok: false, status: 400 });
  assert.equal((await testphaseLauf(db, kaputt, BASIS, siebenVorher)).fehlgeschlagen, 1);
  assert.equal(await db.trialReminder.count(), 0);
  assert.deepEqual((await aktionen(kuerzel)).filter((a) => a.startsWith('trial.reminder')), []);
  const gut = versand();
  assert.equal((await testphaseLauf(db, gut, BASIS, new Date(siebenVorher.getTime() + 3600_000))).erinnert, 1);
  assert.equal(gut.mails.length, 1);
});

test('Ohne Admin-Adresse keine Mail; ohne Versand nur das Ende vermerkt', async () => {
  const kuerzel = await organisation();
  await db.membership.updateMany({ where: { organization: { slug: kuerzel } }, data: { email: null } });
  const v = versand();
  assert.equal((await testphaseLauf(db, v, BASIS, new Date(ende.getTime() - 3 * TAG))).ohneAdresse, 1);
  assert.equal(v.mails.length, 0);

  assert.deepEqual(await testphaseLauf(db, null, BASIS, new Date(ende.getTime() + 60_000)), {
    beendet: 1,
    erinnert: 0,
    fehlgeschlagen: 0,
    ohneAdresse: 0,
    versandAus: true,
  });
  assert.equal((await db.organization.findFirstOrThrow({ where: { slug: kuerzel } })).status, 'SUSPENDED');
  assert.deepEqual((await aktionen(kuerzel)).filter((a) => a === 'trial.ended'), ['trial.ended']);
});
