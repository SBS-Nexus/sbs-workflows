import { expect, test, type Page } from '@playwright/test';
import { anmeldenBeimKonto, kontoApi, testkonten } from './konto';

/**
 * E05B im Hub gegen echten ZITADEL und die echte Datenbank des Hubs:
 * Passworttausch und Sperre beim Konto beenden die Sitzung im Hub, obwohl
 * sie nur im Cookie liegt. ZITADEL schickt das Ereignis signiert an
 * `/auth/konto-ereignis`; der Hub vermerkt die Person, und jede ältere
 * Sitzung gilt nicht mehr: auf Seiten, in der Kopfzeile (`/auth/status`) und
 * in den Sammelrouten. Wer sich danach neu anmeldet, bleibt angemeldet.
 */
if (!process.env.HUB_DATABASE_URL) {
  throw new Error('HUB_DATABASE_URL fehlt: Der Sperrvermerk braucht die Datenbank des Hubs.');
}

test.describe.configure({ mode: 'serial' });

/** Steht nur auf der Seite, wenn sie ohne gültige Sitzung gerendert wurde. */
const ANMELDE_HINWEIS = 'Mit Lernpfade-Konto anmelden';
/** Zustellung im Hintergrund: ZITADEL arbeitet seine Ausführungen nach dem Ereignis ab. */
const ZUSTELLUNG = { timeout: 30_000, intervals: [500, 1000, 2000] };

async function anmelden(page: Page): Promise<void> {
  await page.goto('/auth/anmelden?ziel=%2Ffortschritt');
  await anmeldenBeimKonto(page, testkonten().bestaetigt);
  await expect(page).toHaveURL('/fortschritt');
  expect(await angemeldet(page)).toBe(true);
  expect(await page.request.get('/fortschritt').then((a) => a.text())).not.toContain(ANMELDE_HINWEIS);
}

async function angemeldet(page: Page): Promise<boolean> {
  const antwort = await page.request.get('/auth/status');
  expect(antwort.status()).toBe(200);
  return ((await antwort.json()) as { angemeldet?: boolean }).angemeldet === true;
}

async function sitzungsCookie(page: Page) {
  return (await page.context().cookies()).find((c) => c.name === 'lernpfade_sitzung');
}

test('ein neues Passwort beim Konto beendet die Sitzung im Hub (E05B)', async ({ page }) => {
  const { bestaetigt } = testkonten();
  await anmelden(page);
  expect(await sitzungsCookie(page)).toBeDefined();

  // Wie ein Passworttausch, nachdem jemand Fremdes das alte kannte. ZITADEL
  // beendet dabei keine Sitzung beim Konto; der Hub erfährt es nur über das
  // Ereignis.
  const passwort = (wert: string) =>
    kontoApi('POST', `/v2/users/${bestaetigt.userId}/password`, {
      newPassword: { password: wert, changeRequired: false },
    });
  await passwort(`E2e-Neu-${Date.now()}-aB3!`);
  try {
    // Erst eine Seite: Sie darf keine Cookies setzen, die Sitzung gilt trotzdem nicht mehr.
    await expect
      .poll(async () => (await page.request.get('/fortschritt')).text(), ZUSTELLUNG)
      .toContain(ANMELDE_HINWEIS);
    // Dann die Kopfzeile: abgemeldet, und das Cookie ist gelöscht.
    expect(await angemeldet(page)).toBe(false);
    expect(await sitzungsCookie(page)).toBeUndefined();

    const { sessions = [] } = (await kontoApi('POST', '/v2/sessions/search', {
      queries: [{ userIdQuery: { id: bestaetigt.userId } }],
    })) as { sessions?: unknown[] };
    expect(sessions.length, 'Sitzung beim Konto besteht weiter').toBeGreaterThan(0);
  } finally {
    // Die übrigen Tests melden sich mit dem alten Passwort an.
    await passwort(bestaetigt.passwort);
  }
});

test('eine Sperre beim Konto beendet die Sitzung im Hub; neu angemeldet bleibt man angemeldet (E05B)', async ({
  page,
  browser,
}) => {
  const { bestaetigt } = testkonten();
  await anmelden(page);
  expect((await page.request.get('/api/hub/fortschritt')).status()).toBe(200);

  await kontoApi('POST', `/v2/users/${bestaetigt.userId}/lock`, {});
  try {
    // Die Sammelroute fragt die Apps nicht mehr ab: 401 statt Zugriffstoken.
    await expect
      .poll(async () => (await page.request.get('/api/hub/fortschritt')).status(), ZUSTELLUNG)
      .toBe(401);
    expect(await angemeldet(page)).toBe(false);
  } finally {
    await kontoApi('POST', `/v2/users/${bestaetigt.userId}/unlock`, {});
  }

  // Nach dem Entsperren: Eine neue Anmeldung beginnt nach dem Vermerk und gilt.
  const neu = await (await browser.newContext()).newPage();
  await anmelden(neu);
  expect((await neu.request.get('/api/hub/fortschritt')).status()).toBe(200);
  // Die alte Sitzung bleibt beendet.
  expect(await angemeldet(page)).toBe(false);
  await neu.context().close();
});

test('ohne gültige Signatur nimmt der Hub kein Ereignis an', async ({ request }) => {
  const inhalt = JSON.stringify({
    aggregateID: testkonten().bestaetigt.userId,
    aggregateType: 'user',
    event_type: 'user.locked',
    created_at: new Date().toISOString(),
  });
  const ohne = await request.post('/auth/konto-ereignis', {
    data: inhalt,
    headers: { 'content-type': 'application/json' },
  });
  expect(ohne.status()).toBe(401);
  const falsch = await request.post('/auth/konto-ereignis', {
    data: inhalt,
    headers: {
      'content-type': 'application/json',
      'zitadel-signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}`,
    },
  });
  expect(falsch.status()).toBe(401);
});
