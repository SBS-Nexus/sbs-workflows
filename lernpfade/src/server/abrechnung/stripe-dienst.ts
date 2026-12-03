import Stripe from 'stripe';
import { REVERSE_CHARGE_HINWEIS } from '../../domain/abrechnung/steuer.ts';
import { EreignisUngueltig, type AboStand, type Ereignis, type Zahlungsdienst } from './zahlungsdienst.ts';

/**
 * E7.2 — `Zahlungsdienst` mit Stripe. Schlüssel kommen aus der Umgebung
 * (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) und werden nie ausgegeben.
 * `STRIPE_API_BASIS` richtet den Client in Tests auf eine lokale Attrappe;
 * erlaubt ist dort nur localhost.
 */

export type StripeKonfig = {
  schluessel: string;
  webhookGeheimnis: string;
  apiBasis?: string;
};

function verbindung(apiBasis: string | undefined): { host?: string; port?: number; protocol?: 'http' | 'https' } {
  if (!apiBasis) return {};
  const url = new URL(apiBasis);
  if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error('STRIPE_API_BASIS ist nur für eine lokale Attrappe gedacht.');
  }
  return { host: url.hostname, port: Number(url.port || 80), protocol: url.protocol === 'https:' ? 'https' : 'http' };
}

const kennung = (wert: string | { id: string } | null | undefined): string | null =>
  typeof wert === 'string' ? wert : (wert?.id ?? null);

export function stripeDienst(konfig: StripeKonfig): Zahlungsdienst {
  const stripe = new Stripe(konfig.schluessel, {
    ...verbindung(konfig.apiBasis),
    telemetry: false,
    maxNetworkRetries: 2,
    timeout: 10_000,
    appInfo: { name: 'lernpfade-hub' },
  });

  return {
    testmodus: konfig.schluessel.startsWith('sk_test_'),

    async preisId(schluessel) {
      const preise = await stripe.prices.list({ lookup_keys: [schluessel], active: true, limit: 1 });
      return preise.data[0]?.id ?? null;
    },

    async kunde({ kundeId, rechnung, email, organisationId, bestellnummer }) {
      const reverse = rechnung.steuerfall === 'reverse_charge';
      // E7.5a: Bestellnummer als eigenes Feld auf jeder Rechnung; leer entfernt sie.
      const felder =
        bestellnummer === undefined ? {} : { custom_fields: bestellnummer ? [{ name: 'Bestellnummer', value: bestellnummer }] : ('' as const) };
      const gemeinsam = {
        name: rechnung.firma,
        email: email ?? undefined,
        preferred_locales: ['de'],
        metadata: { organisationId },
        address: { line1: rechnung.strasse, postal_code: rechnung.plz, city: rechnung.ort, country: rechnung.land },
        // Ohne Stripe Tax nur ein Merkmal am Kunden; die Steuer selbst entscheidet der Steuersatz im Checkout.
        tax_exempt: reverse ? ('reverse' as const) : ('none' as const),
      };
      const id = kundeId
        ? (
            await stripe.customers.update(kundeId, {
              ...gemeinsam,
              invoice_settings: { footer: reverse ? REVERSE_CHARGE_HINWEIS : '', ...felder },
            })
          ).id
        : (
            await stripe.customers.create({
              ...gemeinsam,
              invoice_settings: {
                ...(reverse ? { footer: REVERSE_CHARGE_HINWEIS } : {}),
                ...(bestellnummer ? { custom_fields: [{ name: 'Bestellnummer', value: bestellnummer }] } : {}),
              },
            })
          ).id;
      // Am Kunden steht genau die angegebene USt-IdNr.; eine alte (etwa nach einem Umzug) fällt weg.
      const vorhanden = await stripe.customers.listTaxIds(id, { limit: 20 });
      for (const alt of vorhanden.data) {
        if (alt.value !== rechnung.ustId) await stripe.customers.deleteTaxId(id, alt.id);
      }
      if (rechnung.ustId && !vorhanden.data.some((t) => t.value === rechnung.ustId)) {
        await stripe.customers.createTaxId(id, { type: 'eu_vat', value: rechnung.ustId });
      }
      return id;
    },

    async checkout({ kundeId, preisId, plaetze, organisationId, steuersatzId, erfolg, abbruch }) {
      const sitzung = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: kundeId,
        client_reference_id: organisationId,
        metadata: { organisationId },
        line_items: [{ price: preisId, quantity: plaetze }],
        subscription_data: {
          metadata: { organisationId },
          ...(steuersatzId ? { default_tax_rates: [steuersatzId] } : {}),
        },
        // Zahlarten (Karte, SEPA-Lastschrift) stehen in den Dashboard-Einstellungen von Stripe.
        // Die Rechnungsanschrift kommt aus unserem Formular und bleibt (E7.4a): Der Checkout
        // fragt nur nach, was die Zahlart braucht, und überschreibt den Kunden nicht. Sonst
        // passten Steuerfall und Anschrift nicht mehr zusammen.
        billing_address_collection: 'auto',
        locale: 'de',
        success_url: erfolg,
        cancel_url: abbruch,
      });
      if (!sitzung.url) throw new Error('Stripe lieferte keine Checkout-Adresse.');
      return sitzung.url;
    },

    async portal({ kundeId, rueckkehr }) {
      const sitzung = await stripe.billingPortal.sessions.create({ customer: kundeId, return_url: rueckkehr, locale: 'de' });
      return sitzung.url;
    },

    async abo(id): Promise<AboStand> {
      const abo = await stripe.subscriptions.retrieve(id);
      const posten = abo.items.data[0];
      return {
        id: abo.id,
        kundeId: kennung(abo.customer) ?? '',
        status: abo.status,
        intervall: posten?.price.recurring?.interval ?? 'month',
        plaetze: posten?.quantity ?? 0,
        laufzeitEnde: posten?.current_period_end ? new Date(posten.current_period_end * 1000) : null,
        kuendigungZumEnde: abo.cancel_at_period_end,
        organisationId: abo.metadata?.organisationId ?? null,
        testmodus: !abo.livemode,
        einzug: abo.collection_method === 'send_invoice' ? 'send_invoice' : 'charge_automatically',
      };
    },

    ereignis(rohtext, signatur): Ereignis {
      let ereignis: Stripe.Event;
      try {
        ereignis = stripe.webhooks.constructEvent(rohtext, signatur, konfig.webhookGeheimnis);
      } catch {
        throw new EreignisUngueltig();
      }
      const objekt = ereignis.data.object as unknown as Record<string, unknown>;
      return {
        id: ereignis.id,
        typ: ereignis.type,
        objekt: {
          id: typeof objekt.id === 'string' ? objekt.id : undefined,
          object: typeof objekt.object === 'string' ? objekt.object : undefined,
          customer: kennung(objekt.customer as string | { id: string } | null),
          subscription: kennung(objekt.subscription as string | { id: string } | null),
          client_reference_id: typeof objekt.client_reference_id === 'string' ? objekt.client_reference_id : null,
          metadata: (objekt.metadata as Record<string, string> | null) ?? null,
        },
      };
    },
  };
}
