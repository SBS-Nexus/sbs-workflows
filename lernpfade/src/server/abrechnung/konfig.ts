/**
 * E7.2 — Ist die Abrechnung eingerichtet, und für welche Organisation?
 *
 * Ohne `STRIPE_SECRET_KEY` und `STRIPE_WEBHOOK_SECRET` gibt es keine
 * Abrechnung, und die Preisseite verweist auf die E-Mail. Mit Testschlüsseln
 * (`sk_test_…`) sehen nur die Organisationen aus `ABRECHNUNG_TEST_ORGS`
 * (Kürzel, durch Komma getrennt) den Abo-Bereich. Echte Kunden bekommen so
 * nie eine Testkasse zu sehen.
 */

export type AbrechnungKonfig = {
  schluessel: string;
  webhookGeheimnis: string;
  testmodus: boolean;
  testOrgs: ReadonlySet<string>;
  steuersatzId: string | null;
  /** Adresse der AGB für Unternehmen. Ohne sie gibt es im Live-Betrieb keine Bestellung. */
  agbAdresse: string | null;
  apiBasis?: string;
  /** E7.4a: VIES-Attrappe in Tests (`VIES_API_BASIS`, nur localhost); sonst die Schnittstelle der EU. */
  viesBasis?: string;
};

export function abrechnungKonfigAus(env: Record<string, string | undefined>): AbrechnungKonfig | null {
  const schluessel = env.STRIPE_SECRET_KEY?.trim();
  const webhookGeheimnis = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!schluessel || !webhookGeheimnis) return null;
  if (!/^sk_(test|live)_/.test(schluessel) || !webhookGeheimnis.startsWith('whsec_')) return null;
  return {
    schluessel,
    webhookGeheimnis,
    testmodus: schluessel.startsWith('sk_test_'),
    testOrgs: new Set(
      (env.ABRECHNUNG_TEST_ORGS ?? '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    ),
    steuersatzId: env.STRIPE_STEUERSATZ_DE?.trim() || null,
    agbAdresse: env.ABRECHNUNG_AGB_URL?.trim() || null,
    apiBasis: env.STRIPE_API_BASIS?.trim() || undefined,
    viesBasis: env.VIES_API_BASIS?.trim() || undefined,
  };
}

/**
 * Sieht diese Organisation den Abo-Bereich? Live nur mit AGB-Adresse und
 * Steuersatz: Ohne geprüfte AGB wird nicht verkauft (docs/E7-PLAN.md,
 * Abschnitt 6), ohne Steuersatz fehlte die Umsatzsteuer auf der Rechnung.
 */
export function abrechnungFuer(konfig: AbrechnungKonfig | null, kuerzel: string): boolean {
  if (!konfig) return false;
  if (!konfig.testmodus) return konfig.agbAdresse !== null && konfig.steuersatzId !== null;
  return konfig.testOrgs.has('*') || konfig.testOrgs.has(kuerzel);
}
