import { expect, test, type Page } from '@playwright/test';
import { abmelden, ANMELDE_COOKIE, onboardingAbschliessen, STARTSEITE } from './app';
import { ANMELDUNG, anmeldenBeimKonto, hubZugriffstoken, kontoApi, testkonten } from './konto';

/**
 * Eine App am gemeinsamen Konto gegen einen echten ZITADEL (Vertrag
 * docs/learning-auth/; E4.2 Schritt 4, E4.4). Schalter `an`: /anmelden und
 * /registrieren leiten zum Konto. App-eigen ist nur `./app.ts`: Startseite,
 * Cookie-Name, Onboarding und wo „Abmelden“ steht.
 *
 * Seriell: Der zweite Test nutzt das Konto, das der erste verbunden hat.
 */
test.describe.configure({ mode: 'serial' });

test('anmelden über das Konto, Onboarding, abmelden beendet beide Sitzungen', async ({ page }) => {
  const { bestaetigt } = testkonten();
  const beginn = Date.now();

  // Geschützte Seite → die App merkt sich das Ziel → Anmeldung beim Konto.
  await page.goto(STARTSEITE);
  await anmeldenBeimKonto(page, bestaetigt);

  // Neues Konto: zuerst ins Onboarding, nicht ans gemerkte Ziel.
  await expect(page).toHaveURL('/onboarding');
  await onboardingAbschliessen(page);

  // Abmelden in der App meldet auch beim Konto ab und führt zur Startseite.
  await abmelden(page);
  await expect(page).toHaveURL('/');

  // Beide Sitzungen sind weg. Die App schickt wieder zum Konto, statt still
  // anzumelden; das Konto bietet die Adresse höchstens zur Auswahl an und
  // fragt dann erneut nach dem Passwort.
  await page.goto(STARTSEITE);
  await expect(page).toHaveURL(new RegExp(`^${ANMELDUNG}/(loginname|accounts)`));

  // Beim Konto ist keine Sitzung aus diesem Test mehr offen.
  const { sessions = [] } = (await kontoApi('POST', '/v2/sessions/search', {
    queries: [{ userIdQuery: { id: bestaetigt.userId } }],
  })) as { sessions?: Array<{ creationDate: string }> };
  expect(sessions.filter((s) => Date.parse(s.creationDate) >= beginn - 5000)).toEqual([]);
});

test('der zweite Besuch kennt das Konto, und die Rückkanal-Abmeldung beendet die Sitzung', async ({
  page,
}) => {
  const { bestaetigt } = testkonten();

  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, bestaetigt);
  // Das Konto ist schon verbunden (erster Test): kein Onboarding mehr.
  await expect(page).toHaveURL(STARTSEITE);

  // Die Sitzung beim Konto endet von außen, etwa durch Abmelden in einer
  // anderen App. ZITADEL schickt dann ein Logout-Token an die App.
  const { sessions = [] } = (await kontoApi('POST', '/v2/sessions/search', {
    queries: [{ userIdQuery: { id: bestaetigt.userId } }],
  })) as { sessions?: Array<{ id: string }> };
  expect(sessions.length).toBeGreaterThan(0);
  for (const sitzung of sessions) {
    await kontoApi('DELETE', `/v2/sessions/${sitzung.id}`, {});
  }

  // Die Zustellung läuft im Hintergrund von ZITADEL; geprüft wird, bis
  // die App die Sitzung nicht mehr kennt.
  await expect
    .poll(async () => (await page.request.get(STARTSEITE, { maxRedirects: 0 })).status(), {
      timeout: 30_000,
      intervals: [500, 1000, 2000],
    })
    .not.toBe(200);
});

/** Ohne Weiterleitung abgerufen: 200 heißt, die App kennt die Sitzung. */
async function statusVon(page: Page, seite: string): Promise<number> {
  return (await page.request.get(seite, { maxRedirects: 0 })).status();
}

/**
 * Geprüft wird, bis die App die Sitzung nicht mehr kennt (Zustellung im
 * Hintergrund). `seite` muss vorher mit 200 antworten, sonst wartet das nicht.
 */
async function sitzungEndet(page: Page, seite = STARTSEITE): Promise<void> {
  await expect
    .poll(() => statusVon(page, seite), {
      timeout: 30_000,
      intervals: [500, 1000, 2000],
    })
    .not.toBe(200);
}

test('ein neues Passwort beim Konto beendet die Sitzung in der App (E05B)', async ({ page }) => {
  const { bestaetigt } = testkonten();

  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, bestaetigt);
  await expect(page).toHaveURL(STARTSEITE);

  // Wie ein Passworttausch, nachdem jemand Fremdes das alte kannte. ZITADEL
  // beendet dabei keine Sitzung beim Konto und schickt kein Logout-Token;
  // die App erfährt es nur über das Ereignis.
  const passwort = (wert: string) =>
    kontoApi('POST', `/v2/users/${bestaetigt.userId}/password`, {
      newPassword: { password: wert, changeRequired: false },
    });
  await passwort(`E2e-Neu-${Date.now()}-aB3!`);
  try {
    await sitzungEndet(page);
    const { sessions = [] } = (await kontoApi('POST', '/v2/sessions/search', {
      queries: [{ userIdQuery: { id: bestaetigt.userId } }],
    })) as { sessions?: unknown[] };
    expect(sessions.length, 'Sitzung beim Konto besteht weiter').toBeGreaterThan(0);
  } finally {
    // Die übrigen Tests melden sich mit dem alten Passwort an.
    await passwort(bestaetigt.passwort);
  }
});

test('eine Sperre beim Konto beendet die Sitzung in der App (E05B)', async ({ page }) => {
  const { bestaetigt } = testkonten();

  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, bestaetigt);
  await expect(page).toHaveURL(STARTSEITE);

  await kontoApi('POST', `/v2/users/${bestaetigt.userId}/lock`, {});
  try {
    await sitzungEndet(page);
  } finally {
    await kontoApi('POST', `/v2/users/${bestaetigt.userId}/unlock`, {});
  }
});

test('nach einer Kontolöschung kann sich dieselbe Adresse neu anmelden (E05B)', async ({
  page,
}) => {
  const { org } = (await kontoApi('GET', '/admin/v1/orgs/default')) as { org: { id: string } };
  const email = `geloescht-${Date.now()}@aipfad.test`;
  const passwort = `E2e-${Date.now()}-aB3!`;
  const anlegen = async () => {
    const { userId } = (await kontoApi('POST', '/v2/users/human', {
      organization: { orgId: org.id },
      username: email,
      profile: { givenName: 'Ada', familyName: 'Gelöscht' },
      email: { email, isVerified: true },
      password: { password: passwort, changeRequired: false },
    })) as { userId: string };
    return { email, passwort, userId };
  };

  const erstes = await anlegen();
  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, erstes);
  await expect(page).toHaveURL('/onboarding');

  // Vor dem Onboarding leitet die Startseite auch angemeldet weiter; nur
  // /onboarding zeigt, ob die Sitzung noch gilt. Sie endet zusammen mit der
  // Freigabe der Adresse, in einer Transaktion (zentral-loeschung.ts).
  expect(await statusVon(page, '/onboarding')).toBe(200);
  await kontoApi('DELETE', `/v2/users/${erstes.userId}`);
  await sitzungEndet(page, '/onboarding');

  // Dieselbe Adresse, aber eine neue Kennung. Hielte die App die alte Adresse
  // fest, ginge es hier nach /auth/fehler?grund=adresse-vergeben.
  const zweites = await anlegen();
  try {
    expect(zweites.userId).not.toBe(erstes.userId);
    await page.context().clearCookies();
    await page.goto('/anmelden');
    await anmeldenBeimKonto(page, zweites);
    await expect(page).toHaveURL('/onboarding');
  } finally {
    await kontoApi('DELETE', `/v2/users/${zweites.userId}`);
  }
});

/*
 * Ohne Service Worker, nur hier: Dieser Test endet, sobald zum ersten Mal eine
 * Seite der App lädt, also während PythonPfad seinen Service Worker noch
 * einrichtet. Danach stürzte chrome-headless-shell (Linux, CI) mehrfach mit
 * SIGSEGV an derselben Stelle ab, und der nächste Test fand keinen Browser mehr.
 * Dass es an diesem Zusammentreffen liegt, ist naheliegend, aber nicht
 * nachgestellt. Die übrigen Tests behalten den Service Worker.
 */
test.describe('ohne Service Worker', () => {
  test.use({ serviceWorkers: 'block' });

  test('geht der Anmeldezustand verloren, startet die App die Anmeldung selbst neu', async ({
    page,
    context,
  }) => {
    const { bestaetigt } = testkonten();

    await page.goto('/anmelden');
    await expect(page).toHaveURL(new RegExp(`^${ANMELDUNG}/loginname`));
    // Wie nach mehr als dreißig Minuten auf der Seite des Kontos.
    await context.clearCookies({ name: ANMELDE_COOKIE });

    await anmeldenBeimKonto(page, bestaetigt);
    // Kein Hinweis „zu lange gedauert“: Die App startet neu, das Konto
    // bestätigt ohne Rückfrage, und es geht weiter.
    await expect(page).toHaveURL(STARTSEITE);
  });
});

test('das Zugriffstoken des Hubs öffnet die Fortschrittsquelle, sonst nichts', async ({
  page,
  baseURL,
}) => {
  const { bestaetigt } = testkonten();

  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, bestaetigt);
  await expect(page).toHaveURL(STARTSEITE);

  // Der Hub ruft von seinem Server aus ab, ohne Cookie der App (E4.5).
  const token = await hubZugriffstoken(page);
  const quelle = `${baseURL}/api/platform/progress-source`;
  const mit = (kopf?: string) =>
    fetch(quelle, kopf ? { headers: { authorization: kopf } } : undefined);

  const gueltig = await mit(`Bearer ${token}`);
  expect(gueltig.status).toBe(200);
  // Seit E5.7 Schritt B: Version 2 mit Stand je Modul (ohne Titel).
  expect((await gueltig.json()) as { schemaVersion: number; modules: unknown }).toMatchObject({
    schemaVersion: 2,
    modules: expect.any(Array),
  });

  expect((await mit()).status).toBe(401);
  const [kopf, inhalt, signatur] = token.split('.');
  const verfaelscht = `${kopf}.${inhalt}.${(signatur ?? '').slice(0, -4)}AAAA`;
  expect((await mit(`Bearer ${verfaelscht}`)).status).toBe(401);
  expect((await mit('Basic abc')).status).toBe(401);
});

test('ohne bestätigte Adresse geht es nicht in die App', async ({ page }) => {
  const { unbestaetigt } = testkonten();

  await page.goto('/anmelden');
  await anmeldenBeimKonto(page, unbestaetigt);

  // Die Anmelde-App verlangt erst die Bestätigung (EMAIL_VERIFICATION=true).
  await expect(page).toHaveURL(new RegExp(`^${ANMELDUNG}/verify`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E-Mail-Adresse bestätigen');
});

test('registrieren öffnet die Registrierung beim Konto', async ({ page }) => {
  await page.goto('/registrieren');
  await expect(page).toHaveURL(new RegExp(`^${ANMELDUNG}/register`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Konto erstellen');
});
