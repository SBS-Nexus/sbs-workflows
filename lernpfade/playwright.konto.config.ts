import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Hub gegen einen echten ZITADEL (E4.5b). Die Testumgebung startet
 * konto/pruefung/e2e/starte.sh; die Werte für den Hub liegen in
 * $KONTO_E2E_DIR/hub.env. Ohne Wiederholungen.
 */
const kontoDir = process.env.KONTO_E2E_DIR;
if (!kontoDir) throw new Error('KONTO_E2E_DIR fehlt. Erst konto/pruefung/e2e/starte.sh ausführen.');
process.loadEnvFile(path.join(kontoDir, 'hub.env'));

const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DNS_PORT = 3299;
/** DNS-Attrappe; die Strecke trägt dort TXT-Werte ein (e2e-konto/hub-domain.spec.ts). */
const DNS_ATTRAPPE = `http://127.0.0.1:${DNS_PORT}`;
const STRIPE_PORT = 3297;
/** E7.2: Stripe-Attrappe mit Testkasse und Testportal (e2e-konto/hub-abo.spec.ts). */
const STRIPE_ATTRAPPE = `http://127.0.0.1:${STRIPE_PORT}`;
/** Testwerte ohne Bedeutung, nur für Hub und Attrappe in dieser Strecke. */
const STRIPE_TEST = {
  STRIPE_SECRET_KEY: 'sk_test_e2e_ohne_bedeutung',
  STRIPE_WEBHOOK_SECRET: 'whsec_e2e_ohne_bedeutung',
  // E7.4a: Ohne Steuersatz bestellt keine Firma in Deutschland; die Testkasse zeigt ihn an.
  STRIPE_STEUERSATZ_DE: 'txr_e2e_19',
};
const VIES_PORT = 3296;
/** E7.4a: VIES-Attrappe für die Prüfung der USt-IdNr. (e2e-konto/hub-abo.spec.ts). */
const VIES_ATTRAPPE = `http://127.0.0.1:${VIES_PORT}`;

export default defineConfig({
  testDir: './e2e-konto',
  testMatch: /hub-.*\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // E5.4: DNS-Attrappe für den Beitritt per Domain (DNS-over-HTTPS).
      command: `node e2e-konto/dns-attrappe.mjs`,
      env: { DNS_ATTRAPPE_PORT: String(DNS_PORT) },
      url: `${DNS_ATTRAPPE}/bereit`,
      reuseExistingServer: false,
      timeout: 20_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // E7.2: Stripe-Attrappe; schickt dem Hub signierte Webhooks.
      command: `node e2e-konto/stripe-attrappe.mjs`,
      env: {
        STRIPE_ATTRAPPE_PORT: String(STRIPE_PORT),
        STRIPE_WEBHOOK_SECRET: STRIPE_TEST.STRIPE_WEBHOOK_SECRET,
        HUB_WEBHOOK_URL: `${BASE_URL}/api/abrechnung/stripe`,
      },
      url: `${STRIPE_ATTRAPPE}/bereit`,
      reuseExistingServer: false,
      timeout: 20_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // E7.4a: VIES-Attrappe mit festen Nummern (gültig, ungültig, nicht erreichbar).
      command: `node e2e-konto/vies-attrappe.mjs`,
      env: { VIES_ATTRAPPE_PORT: String(VIES_PORT) },
      url: `${VIES_ATTRAPPE}/bereit`,
      reuseExistingServer: false,
      timeout: 20_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: `npm run start -- --port ${PORT}`,
      // E5.1: Die Datenbank des Hubs heißt in der CI HUB_DATABASE_URL, weil
      // DATABASE_URL dort AIPfad gehört. Ohne sie sind Organisationen aus.
      env: {
        ...(process.env as Record<string, string>),
        DATABASE_URL: process.env.HUB_DATABASE_URL ?? '',
        DOMAIN_DOH_URL: `${DNS_ATTRAPPE}/dns-query`,
        // E7.2: Abrechnung im Testmodus gegen die Attrappe, für alle Organisationen der Strecke.
        ...STRIPE_TEST,
        STRIPE_API_BASIS: STRIPE_ATTRAPPE,
        VIES_API_BASIS: VIES_ATTRAPPE,
        ABRECHNUNG_TEST_ORGS: '*',
        // Alte Adresse für die Weiterleitung zur Hub-Adresse (e2e-konto/hub-adresse.spec.ts).
        HUB_ALTE_HOSTS: 'alt.lernpfade.test',
      },
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
