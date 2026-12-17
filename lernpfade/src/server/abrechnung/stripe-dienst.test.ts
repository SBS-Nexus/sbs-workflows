import assert from 'node:assert/strict';
import { test } from 'node:test';
import Stripe from 'stripe';
import { abrechnungFuer, abrechnungKonfigAus } from './konfig.ts';
import { stripeDienst } from './stripe-dienst.ts';
import { EreignisUngueltig } from './zahlungsdienst.ts';

/** Testwerte, keine echten Schlüssel. */
const GEHEIM = 'whsec_testwert_ohne_bedeutung';
const dienst = stripeDienst({ schluessel: 'sk_test_ohne_bedeutung', webhookGeheimnis: GEHEIM });

test('Webhook: gültige Signatur wird gelesen, ungültige und veraltete abgewiesen', () => {
  const rohtext = JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_1', object: 'checkout.session', customer: 'cus_1', subscription: 'sub_1', client_reference_id: 'org_1', metadata: { organisationId: 'org_1' } } },
  });
  const stripe = new Stripe('sk_test_ohne_bedeutung');
  const signatur = stripe.webhooks.generateTestHeaderString({ payload: rohtext, secret: GEHEIM });
  assert.deepEqual(dienst.ereignis(rohtext, signatur), {
    id: 'evt_1',
    typ: 'checkout.session.completed',
    objekt: { id: 'cs_1', object: 'checkout.session', customer: 'cus_1', subscription: 'sub_1', client_reference_id: 'org_1', metadata: { organisationId: 'org_1' } },
  });
  assert.throws(() => dienst.ereignis(rohtext.replace('sub_1', 'sub_2'), signatur), EreignisUngueltig);
  assert.throws(() => dienst.ereignis(rohtext, 'kaputt'), EreignisUngueltig);
  const alt = stripe.webhooks.generateTestHeaderString({ payload: rohtext, secret: GEHEIM, timestamp: Math.floor(Date.now() / 1000) - 3600 });
  assert.throws(() => dienst.ereignis(rohtext, alt), EreignisUngueltig, 'älter als 5 Minuten');
  const fremd = stripe.webhooks.generateTestHeaderString({ payload: rohtext, secret: 'whsec_anderes' });
  assert.throws(() => dienst.ereignis(rohtext, fremd), EreignisUngueltig);
});

test('API-Basis nur für eine lokale Attrappe', () => {
  assert.throws(() => stripeDienst({ schluessel: 'sk_test_x', webhookGeheimnis: GEHEIM, apiBasis: 'https://boese.example' }));
  assert.doesNotThrow(() => stripeDienst({ schluessel: 'sk_test_x', webhookGeheimnis: GEHEIM, apiBasis: 'http://127.0.0.1:3298' }));
});

test('Konfiguration: ohne Schlüssel aus, Testmodus nur für freigeschaltete Organisationen', () => {
  assert.equal(abrechnungKonfigAus({}), null);
  assert.equal(abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'sk_test_x' }), null);
  assert.equal(abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'pk_test_x', STRIPE_WEBHOOK_SECRET: GEHEIM }), null, 'kein öffentlicher Schlüssel');
  const test_ = abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: GEHEIM, ABRECHNUNG_TEST_ORGS: 'sbs-deutschland, demo' });
  assert.equal(test_?.testmodus, true);
  assert.equal(abrechnungFuer(test_, 'sbs-deutschland'), true);
  assert.equal(abrechnungFuer(test_, 'demo'), true);
  assert.equal(abrechnungFuer(test_, 'kunde-gmbh'), false);
  const alle = abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: GEHEIM, ABRECHNUNG_TEST_ORGS: '*' });
  assert.equal(abrechnungFuer(alle, 'kunde-gmbh'), true);
  const liveOhneAgb = abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'sk_live_x', STRIPE_WEBHOOK_SECRET: GEHEIM, STRIPE_STEUERSATZ_DE: 'txr_1' });
  assert.equal(liveOhneAgb?.testmodus, false);
  assert.equal(liveOhneAgb?.steuersatzId, 'txr_1');
  assert.equal(abrechnungFuer(liveOhneAgb, 'kunde-gmbh'), false, 'live nur mit AGB');
  const liveOhneSteuer = abrechnungKonfigAus({ STRIPE_SECRET_KEY: 'sk_live_x', STRIPE_WEBHOOK_SECRET: GEHEIM, ABRECHNUNG_AGB_URL: 'https://www.lernpfade.net/agb' });
  assert.equal(abrechnungFuer(liveOhneSteuer, 'kunde-gmbh'), false, 'live nur mit Steuersatz (E7.4a)');
  const live = abrechnungKonfigAus({
    STRIPE_SECRET_KEY: 'sk_live_x',
    STRIPE_WEBHOOK_SECRET: GEHEIM,
    ABRECHNUNG_AGB_URL: 'https://www.lernpfade.net/agb',
    STRIPE_STEUERSATZ_DE: 'txr_1',
    VIES_API_BASIS: 'http://127.0.0.1:3296',
  });
  assert.equal(abrechnungFuer(live, 'kunde-gmbh'), true);
  assert.equal(live?.viesBasis, 'http://127.0.0.1:3296');
  assert.equal(abrechnungFuer(null, 'kunde-gmbh'), false);
});
