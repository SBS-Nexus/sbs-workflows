#!/usr/bin/env node
/**
 * E7.2 — Stripe-Attrappe für die Strecke „Abo“.
 *
 * Beantwortet genau die API-Aufrufe, die der Hub macht (Preise, Kunden,
 * USt-IdNr., Checkout, Abos, Kundenportal). Statt der Stripe-Seiten gibt es
 * eine Testkasse und ein Testportal. Deren Knöpfe ändern das Abo und schicken
 * dem Hub signierte Webhooks, so wie Stripe es täte (Header
 * `Stripe-Signature: t=…,v1=HMAC-SHA256`). Lauscht nur auf 127.0.0.1.
 * Alle Schlüssel hier sind Testwerte ohne Bedeutung.
 *
 * E7.5a: Das Angebot für Unternehmen erstellt SBS Deutschland im Dashboard.
 * Die Seite `/angebote` spielt diese Arbeit nach: Sie zeigt die Kunden mit
 * Bestellnummer und legt auf Knopfdruck das Abo per Rechnung an (ohne
 * Metadaten, wie aus einem Angebot); später lässt sich die Rechnung
 * überfällig melden.
 */
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.STRIPE_ATTRAPPE_PORT ?? 3297);
const BASIS = `http://127.0.0.1:${PORT}`;
const WEBHOOK = process.env.HUB_WEBHOOK_URL;
const GEHEIM = process.env.STRIPE_WEBHOOK_SECRET;
if (!WEBHOOK || !GEHEIM) throw new Error('HUB_WEBHOOK_URL und STRIPE_WEBHOOK_SECRET fehlen.');

const PREISE = {
  lernpfade_team_jaehrlich: { id: 'price_team_jaehrlich', interval: 'year' },
  lernpfade_team_monatlich: { id: 'price_team_monatlich', interval: 'month' },
};
/** E7.5a: Preis aus dem Angebot (im Dashboard angelegt, ohne Lookup-Key). */
const ANGEBOTSPREIS = { id: 'price_unternehmen_angebot', interval: 'year' };
const kunden = new Map();
const sitzungen = new Map();
const abos = new Map();
const kennung = (vorsatz) => `${vorsatz}_${randomBytes(6).toString('hex')}`;
const ersetzen = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const html = (wert) => String(wert ?? '').replace(/[&<>"']/g, (z) => ersetzen[z]);

/** E7.4a: Rechnungsdaten am Kunden, wie der Hub sie setzt. */
function kundeAktualisieren(k, f) {
  if (f.name !== undefined) k.name = f.name;
  if (f['address[country]'] !== undefined) k.land = f['address[country]'];
  if (f['address[city]'] !== undefined) k.ort = f['address[city]'];
  if (f.tax_exempt !== undefined) k.steuerbefreit = f.tax_exempt;
  if (f['invoice_settings[footer]'] !== undefined) k.fusszeile = f['invoice_settings[footer]'];
  // E7.5a: Bestellnummer als Feld auf jeder Rechnung; leerer Wert entfernt sie.
  if (f['invoice_settings[custom_fields]'] === '') k.bestellnummer = '';
  if (f['invoice_settings[custom_fields][0][name]'] === 'Bestellnummer') {
    k.bestellnummer = f['invoice_settings[custom_fields][0][value]'] ?? '';
  }
}

/** Formular-Körper (a[b][0][c]=x) in ein flaches Wörterbuch. */
function felder(text) {
  return Object.fromEntries(new URLSearchParams(text));
}

function koerper(anfrage) {
  return new Promise((gut, schlecht) => {
    let daten = '';
    anfrage.on('data', (teil) => {
      daten += teil;
      if (daten.length > 100_000) schlecht(new Error('zu groß'));
    });
    anfrage.on('end', () => gut(daten));
    anfrage.on('error', schlecht);
  });
}

function json(antwort, status, wert) {
  antwort.writeHead(status, { 'content-type': 'application/json', 'request-id': kennung('req') });
  antwort.end(JSON.stringify(wert));
}

function aboObjekt(abo) {
  const preis = [...Object.values(PREISE), ANGEBOTSPREIS].find((p) => p.id === abo.preis);
  return {
    id: abo.id,
    object: 'subscription',
    customer: abo.kunde,
    status: abo.status,
    collection_method: abo.einzug ?? 'charge_automatically',
    cancel_at_period_end: abo.kuendigen,
    livemode: false,
    metadata: abo.metadata,
    items: {
      object: 'list',
      data: [
        {
          id: `si_${abo.id}`,
          object: 'subscription_item',
          quantity: abo.menge,
          current_period_end: abo.ende,
          price: { id: abo.preis, object: 'price', recurring: { interval: preis?.interval ?? 'month' } },
        },
      ],
    },
  };
}

function rechnung(abo) {
  return { id: kennung('in'), object: 'invoice', customer: abo.kunde, subscription: abo.id };
}

async function sendeEreignis(typ, objekt) {
  const ereignis = { id: kennung('evt'), object: 'event', type: typ, livemode: false, data: { object: objekt } };
  const rohtext = JSON.stringify(ereignis);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', GEHEIM).update(`${t}.${rohtext}`).digest('hex');
  const antwort = await fetch(WEBHOOK, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'stripe-signature': `t=${t},v1=${v1}` },
    body: rohtext,
  });
  if (antwort.status !== 200) throw new Error(`Hub nahm ${typ} nicht an (${antwort.status})`);
}

/** E7.4a: Was auf der Rechnung stünde – Empfänger, USt-IdNr., Steuer und Hinweis. */
function rechnungsangaben(s) {
  const k = kunden.get(s.kunde);
  if (!k) return '';
  const nummern = k.steuer.map((x) => x.value).join(', ') || 'keine';
  const steuer = s.steuersatz
    ? `Umsatzsteuer: ${html(s.steuersatz)}`
    : k.steuerbefreit === 'reverse'
      ? 'Ohne Umsatzsteuer (Reverse Charge)'
      : 'Ohne Steuersatz';
  const hinweis = k.fusszeile ? `<p>Hinweis auf der Rechnung: ${html(k.fusszeile)}</p>` : '';
  return `<p>Rechnung an: ${html(k.name)}, ${html(k.ort)}, ${html(k.land)}</p><p>USt-IdNr.: ${html(nummern)}</p><p>${steuer}</p>${hinweis}`;
}

const seite = (titel, inhalt) =>
  `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${titel}</title></head><body><main><h1>${titel}</h1>${inhalt}</main></body></html>`;

createServer(async (anfrage, antwort) => {
  try {
    const url = new URL(anfrage.url ?? '/', BASIS);
    const pfad = url.pathname;
    const methode = anfrage.method ?? 'GET';

    if (pfad === '/bereit') return antwort.writeHead(200).end('bereit');

    // --- API ---
    if (methode === 'GET' && pfad === '/v1/prices') {
      const schluessel = [...url.searchParams.entries()].filter(([k]) => k.startsWith('lookup_keys')).map(([, v]) => v);
      const daten = schluessel.map((s) => PREISE[s]).filter(Boolean).map((p) => ({ id: p.id, object: 'price', active: true }));
      return json(antwort, 200, { object: 'list', data: daten, has_more: false, url: '/v1/prices' });
    }
    if (methode === 'POST' && pfad === '/v1/customers') {
      const f = felder(await koerper(anfrage));
      const id = kennung('cus');
      const k = { id, name: '', land: '', ort: '', steuerbefreit: 'none', fusszeile: '', bestellnummer: '', steuer: [] };
      kundeAktualisieren(k, f);
      kunden.set(id, k);
      return json(antwort, 200, { id, object: 'customer', name: k.name });
    }
    let treffer = /^\/v1\/customers\/([^/]+)$/.exec(pfad);
    if (methode === 'POST' && treffer) {
      const f = felder(await koerper(anfrage));
      const k = kunden.get(treffer[1]);
      if (!k) return json(antwort, 404, { error: { type: 'invalid_request_error', message: 'No such customer' } });
      kundeAktualisieren(k, f);
      return json(antwort, 200, { id: k.id, object: 'customer', name: k.name });
    }
    treffer = /^\/v1\/customers\/([^/]+)\/tax_ids$/.exec(pfad);
    if (treffer) {
      const k = kunden.get(treffer[1]);
      if (!k) return json(antwort, 404, { error: { type: 'invalid_request_error', message: 'No such customer' } });
      if (methode === 'POST') {
        const f = felder(await koerper(anfrage));
        const steuer = { id: kennung('txi'), object: 'tax_id', type: f.type, value: f.value };
        k.steuer.push(steuer);
        return json(antwort, 200, steuer);
      }
      return json(antwort, 200, { object: 'list', data: k.steuer, has_more: false, url: pfad });
    }
    treffer = /^\/v1\/customers\/([^/]+)\/tax_ids\/([^/]+)$/.exec(pfad);
    if (methode === 'DELETE' && treffer) {
      const k = kunden.get(treffer[1]);
      if (!k) return json(antwort, 404, { error: { type: 'invalid_request_error', message: 'No such customer' } });
      k.steuer = k.steuer.filter((s) => s.id !== treffer[2]);
      return json(antwort, 200, { id: treffer[2], object: 'tax_id', deleted: true });
    }
    if (methode === 'POST' && pfad === '/v1/checkout/sessions') {
      const f = felder(await koerper(anfrage));
      const id = kennung('cs_test');
      sitzungen.set(id, {
        id,
        kunde: f.customer,
        preis: f['line_items[0][price]'],
        menge: Number(f['line_items[0][quantity]']),
        organisationId: f['subscription_data[metadata][organisationId]'],
        steuersatz: f['subscription_data[default_tax_rates][0]'] ?? null,
        erfolg: f.success_url,
        abbruch: f.cancel_url,
      });
      return json(antwort, 200, { id, object: 'checkout.session', url: `${BASIS}/kasse/${id}` });
    }
    treffer = /^\/v1\/subscriptions\/([^/]+)$/.exec(pfad);
    if (methode === 'GET' && treffer) {
      const abo = abos.get(treffer[1]);
      if (!abo) return json(antwort, 404, { error: { type: 'invalid_request_error', message: 'No such subscription' } });
      return json(antwort, 200, aboObjekt(abo));
    }
    if (methode === 'POST' && pfad === '/v1/billing_portal/sessions') {
      const f = felder(await koerper(anfrage));
      const ziel = new URL(`${BASIS}/portal/${f.customer}`);
      ziel.searchParams.set('zurueck', f.return_url);
      return json(antwort, 200, { id: kennung('bps'), object: 'billing_portal.session', url: ziel.toString() });
    }

    // --- Testkasse und Testportal ---
    treffer = /^\/kasse\/([^/]+)$/.exec(pfad);
    if (methode === 'GET' && treffer && sitzungen.has(treffer[1])) {
      const s = sitzungen.get(treffer[1]);
      antwort.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return antwort.end(
        seite(
          'Testkasse',
          `<p>${s.menge} Plätze</p>${rechnungsangaben(s)}<form method="post" action="/kasse/${s.id}/bezahlen"><button type="submit">Bezahlen</button></form><p><a href="${html(s.abbruch)}">Abbrechen</a></p>`,
        ),
      );
    }
    treffer = /^\/kasse\/([^/]+)\/bezahlen$/.exec(pfad);
    if (methode === 'POST' && treffer && sitzungen.has(treffer[1])) {
      const s = sitzungen.get(treffer[1]);
      const preis = Object.values(PREISE).find((p) => p.id === s.preis);
      const tage = preis?.interval === 'year' ? 365 : 30;
      const abo = {
        id: kennung('sub'),
        kunde: s.kunde,
        preis: s.preis,
        menge: s.menge,
        status: 'active',
        kuendigen: false,
        ende: Math.floor(Date.now() / 1000) + tage * 86400,
        metadata: { organisationId: s.organisationId },
        einzug: 'charge_automatically',
      };
      abos.set(abo.id, abo);
      await sendeEreignis('checkout.session.completed', {
        id: s.id,
        object: 'checkout.session',
        customer: s.kunde,
        subscription: abo.id,
        client_reference_id: s.organisationId,
        metadata: { organisationId: s.organisationId },
      });
      await sendeEreignis('customer.subscription.created', aboObjekt(abo));
      await sendeEreignis('invoice.paid', rechnung(abo));
      antwort.writeHead(303, { location: s.erfolg });
      return antwort.end();
    }
    treffer = /^\/portal\/([^/]+)$/.exec(pfad);
    if (methode === 'GET' && treffer) {
      const zurueck = url.searchParams.get('zurueck') ?? '/';
      const ziel = (aktion) => `/portal/${treffer[1]}/${aktion}?zurueck=${encodeURIComponent(zurueck)}`;
      antwort.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return antwort.end(
        seite(
          'Testportal',
          `<form method="post" action="${ziel('plaetze-8')}"><button type="submit">Plätze auf 8</button></form>` +
            `<form method="post" action="${ziel('zahlung-scheitert')}"><button type="submit">Zahlung scheitert</button></form>` +
            `<form method="post" action="${ziel('zahlung-nachholen')}"><button type="submit">Zahlung nachholen</button></form>` +
            `<form method="post" action="${ziel('kuendigen')}"><button type="submit">Kündigen</button></form>` +
            `<p><a href="${zurueck}">Zurück</a></p>`,
        ),
      );
    }
    treffer = /^\/portal\/([^/]+)\/(plaetze-8|zahlung-scheitert|zahlung-nachholen|kuendigen)$/.exec(pfad);
    if (methode === 'POST' && treffer) {
      const abo = [...abos.values()].find((a) => a.kunde === treffer[1]);
      if (abo) {
        const aktion = treffer[2];
        if (aktion === 'plaetze-8') abo.menge = 8;
        if (aktion === 'kuendigen') abo.kuendigen = true;
        // Wie bei Stripe: erst die Rechnung, dann der neue Stand des Abos.
        if (aktion === 'zahlung-scheitert') {
          abo.status = 'past_due';
          await sendeEreignis('invoice.payment_failed', rechnung(abo));
        }
        if (aktion === 'zahlung-nachholen') {
          abo.status = 'active';
          await sendeEreignis('invoice.paid', rechnung(abo));
        }
        await sendeEreignis('customer.subscription.updated', aboObjekt(abo));
      }
      antwort.writeHead(303, { location: url.searchParams.get('zurueck') ?? '/' });
      return antwort.end();
    }

    // --- E7.5a: Angebote, wie SBS Deutschland sie im Dashboard bearbeitet ---
    if (methode === 'GET' && pfad === '/angebote') {
      const zeilen = [...kunden.values()]
        .map(
          (k) =>
            `<li>${html(k.name)} · Bestellnummer: ${html(k.bestellnummer || '–')}` +
            `<form method="post" action="/angebote/${k.id}/annehmen"><label>Plätze <input name="plaetze" type="number" value="60"></label> <button type="submit">Angebot angenommen: ${html(k.name)}</button></form>` +
            `<form method="post" action="/angebote/${k.id}/ueberfaellig"><button type="submit">Rechnung überfällig: ${html(k.name)}</button></form></li>`,
        )
        .join('');
      antwort.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return antwort.end(seite('Angebote', `<ul>${zeilen}</ul>`));
    }
    treffer = /^\/angebote\/([^/]+)\/(annehmen|ueberfaellig)$/.exec(pfad);
    if (methode === 'POST' && treffer && kunden.has(treffer[1])) {
      const k = kunden.get(treffer[1]);
      if (treffer[2] === 'annehmen') {
        const f = felder(await koerper(anfrage));
        const abo = {
          id: kennung('sub'),
          kunde: k.id,
          preis: ANGEBOTSPREIS.id,
          menge: Number(f.plaetze),
          status: 'active',
          kuendigen: false,
          ende: Math.floor(Date.now() / 1000) + 365 * 86400,
          metadata: {},
          einzug: 'send_invoice',
        };
        abos.set(abo.id, abo);
        // Bei Rechnungskauf ist das Abo sofort aktiv; die erste Rechnung ist offen, nicht bezahlt.
        await sendeEreignis('customer.subscription.created', aboObjekt(abo));
      } else {
        const abo = [...abos.values()].find((a) => a.kunde === k.id);
        if (abo) await sendeEreignis('invoice.overdue', rechnung(abo));
      }
      antwort.writeHead(303, { location: '/angebote' });
      return antwort.end();
    }

    return json(antwort, 404, { error: { type: 'invalid_request_error', message: `Unbekannt: ${methode} ${pfad}` } });
  } catch (fehler) {
    console.error('stripe-attrappe', fehler);
    return json(antwort, 500, { error: { type: 'api_error', message: 'Attrappe gescheitert' } });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Stripe-Attrappe auf ${BASIS}`));
