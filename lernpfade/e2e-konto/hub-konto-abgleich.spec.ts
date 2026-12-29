import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import { expect, test } from '@playwright/test';
import { personAnlegen, personenEntfernen, personLesen } from './aipfad-daten';
import { kontoApi, testkonten } from './konto';

/**
 * Konto-Abgleich gegen echten ZITADEL, die echte Datenbank des Hubs und ein
 * laufendes AIPfad: Eine Löschung, deren Ereignis Hub und App nie erreicht hat,
 * wird nachgeholt. Der Hub beendet die Mitgliedschaft, AIPfad merkt die Person
 * vor. Fehlt dem Dienstkonto die Rolle, antwortet ZITADEL auch für lebende
 * Konten mit 404; das darf niemanden treffen. Beides hängt an Eigenheiten von
 * ZITADEL (Fehlerkennung, Ereignisname, Zielgruppe des Tokens), die eine
 * Attrappe nur nachahmt (`src/server/konto/konto-auskunft.ts`).
 */
const DATENBANK = process.env.HUB_DATABASE_URL;
if (!DATENBANK) {
  throw new Error('HUB_DATABASE_URL fehlt: Der Abgleich braucht die Datenbank des Hubs.');
}

const ROLLE = 'ORG_OWNER_VIEWER';
/** ZITADEL baut seine Tabellen im Hintergrund nach; eine Rolle wirkt deshalb kurz verzögert. */
const NACHLAUF = { timeout: 60_000, intervals: [500, 1000, 2000] };

type Lauf = {
  geprueft: number;
  geloescht: number;
  ohneBeleg: number;
  abbruch: { grund: string; status?: number } | null;
  fehler: string[];
  /** Nur beim Abgleich der Apps. */
  vorgemerkt?: Record<string, number>;
};

/** Ein Abgleich mit dem Code des Hubs und seinem Dienstkonto, in eigenem Prozess. */
async function abgleich(...art: 'apps'[]): Promise<Lauf> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--conditions=react-server', '--experimental-strip-types', 'e2e-konto/abgleich-lauf.ts', ...art],
    { env: { ...process.env, DATABASE_URL: DATENBANK }, timeout: 60_000 },
  );
  return JSON.parse(stdout.trim().split('\n').at(-1) ?? '') as Lauf;
}

test('eine verpasste Löschung wird in Hub und App nachgeholt, ohne Berechtigung geschieht nichts', async () => {
  test.setTimeout(240_000);
  const { bestaetigt } = testkonten();
  const kennung = randomUUID().slice(0, 8);
  const email = `verpasst-${kennung}@aipfad.test`;
  const { org } = (await kontoApi('GET', '/admin/v1/orgs/default')) as { org: { id: string } };

  const { result: maschinen = [] } = (await kontoApi('POST', '/v2/users', {
    queries: [{ userNameQuery: { userName: 'lernpfade-plattform', method: 'TEXT_QUERY_METHOD_EQUALS' } }],
  })) as { result?: { userId: string }[] };
  expect(maschinen).toHaveLength(1);
  const dienst = maschinen[0]!.userId;
  const rolle = (was: 'Create' | 'Delete') =>
    kontoApi('POST', `/zitadel.internal_permission.v2.InternalPermissionService/${was}Administrator`, {
      userId: dienst,
      resource: { organizationId: org.id },
      ...(was === 'Create' ? { roles: [ROLLE] } : {}),
    });

  const db = new pg.Client({ connectionString: DATENBANK });
  await db.connect();
  const anzahl = async (sql: string, wert: string) =>
    Number((await db.query<{ n: string }>(`SELECT count(*) AS n FROM ${sql}`, [wert])).rows[0]?.n);

  // Ein Konto, das es nicht mehr gibt. Das Ereignis kommt hier an, findet aber
  // noch keine Mitgliedschaft; der Vermerk zeigt, dass es durch ist.
  const { userId } = (await kontoApi('POST', '/v2/users/human', {
    organization: { orgId: org.id },
    username: email,
    profile: { givenName: 'Vera', familyName: 'Verpasst' },
    email: { email, isVerified: true },
  })) as { userId: string };
  await kontoApi('DELETE', `/v2/users/${userId}`);
  await expect.poll(() => anzahl('session_revocations WHERE sub = $1', userId), NACHLAUF).toBe(1);
  await db.query('DELETE FROM session_revocations WHERE sub = $1', [userId]);

  const orgId = `e2e-abgleich-${kennung}`;
  const mitglied = (id: string, sub: string, adresse: string, role: string) =>
    db.query(
      `INSERT INTO memberships (id, "organizationId", sub, "displayName", role, email) VALUES ($1, $2, $3, 'E2E Abgleich', $4::"OrgRole", $5)`,
      [`${id}-${kennung}`, orgId, sub, role, adresse],
    );
  const verpasst = () => anzahl('memberships WHERE sub = $1', userId);
  const lebend = () => anzahl(`memberships WHERE id = 'lebt-' || $1`, kennung);
  const inAipfad = { lebt: `e2e-lebt-${kennung}`, verpasst: `e2e-verpasst-${kennung}` };

  let rolleFehlt = false;
  try {
    await db.query(
      'INSERT INTO organizations (id, slug, name, "createdBySub", "updatedAt") VALUES ($1, $1, $2, $3, now())',
      [orgId, 'E2E Konto-Abgleich', bestaetigt.userId],
    );
    await mitglied('lebt', bestaetigt.userId, bestaetigt.email, 'ADMIN');
    await personAnlegen(inAipfad.lebt, bestaetigt.userId, `lebt-${email}`);

    // Ohne Rolle: Schon die Frage nach dem lebenden Konto bleibt unklar.
    rolleFehlt = true;
    await rolle('Delete');
    await expect.poll(async () => (await abgleich()).abbruch?.grund, NACHLAUF).toBe('Berechtigung');
    // Erst jetzt entsteht die verpasste Löschung: eine Mitgliedschaft ohne Konto.
    await mitglied('verpasst', userId, email, 'LEARNER');
    await personAnlegen(inAipfad.verpasst, userId, email);
    expect((await abgleich()).abbruch?.grund).toBe('Berechtigung');
    expect([await verpasst(), await lebend()]).toEqual([1, 1]);
    expect(await abgleich('apps')).toMatchObject({ abbruch: { grund: 'Berechtigung' }, vorgemerkt: {}, fehler: [] });
    expect(await personLesen(userId)).toEqual({ email, vorgemerkt: false });

    // Mit Rolle: Das gelöschte Konto verliert seine Mitgliedschaft, das lebende nicht.
    await rolle('Create');
    rolleFehlt = false;
    await expect.poll(async () => (await abgleich()).abbruch, NACHLAUF).toBeNull();
    expect([await verpasst(), await lebend()]).toEqual([0, 1]);
    expect(await anzahl('session_revocations WHERE sub = $1', userId)).toBe(1);

    // AIPfad nennt dem Hub beide, vorgemerkt wird nur das gelöschte Konto.
    // Eine Minute nach dem Start gleicht der laufende Hub selbst ab. Trifft er
    // diesen Augenblick, hat er die Person schon vorgemerkt, vor oder während
    // unseres Laufs. Entscheidend ist darum der Stand in AIPfad, unten gelesen.
    const { geloescht, vorgemerkt, ...lauf } = await abgleich('apps');
    expect(lauf).toMatchObject({ abbruch: null, fehler: [] });
    expect([
      { geloescht: 1, vorgemerkt: { ai: 1 } },
      { geloescht: 1, vorgemerkt: { ai: 0 } },
      { geloescht: 0, vorgemerkt: {} },
    ]).toContainEqual({ geloescht, vorgemerkt });
    expect(await personLesen(userId)).toEqual({ email: `geloescht-${inAipfad.verpasst}@konto.invalid`, vorgemerkt: true });
    expect(await personLesen(bestaetigt.userId)).toMatchObject({ vorgemerkt: false });
    // Vorgemerkte nennt AIPfad nicht mehr; der nächste Lauf hat nichts zu tun.
    expect(await abgleich('apps')).toMatchObject({ geloescht: 0, vorgemerkt: {}, abbruch: null, fehler: [] });

    const { rows } = await db.query<{ action: string; targetId: string; summary: string }>(
      'SELECT action, "targetId", summary FROM audit_entries WHERE "organizationId" = $1',
      [orgId],
    );
    expect(rows).toEqual([
      {
        action: 'membership.account-deleted',
        targetId: `verpasst-${kennung}`,
        summary: 'Das Lernpfade-Konto eines Mitglieds (Lernend) wurde gelöscht. Die Mitgliedschaft ist beendet.',
      },
    ]);
  } finally {
    if (rolleFehlt) await rolle('Create');
    await db.query('DELETE FROM organizations WHERE id = $1', [orgId]);
    await db.end();
    await personenEntfernen(Object.values(inAipfad));
  }
});
