/**
 * E7.2 — Schnittstelle zum Zahlungsanbieter. Die Geschäftslogik
 * (`abos.ts`) kennt nur diese Schnittstelle; `stripe-dienst.ts` setzt sie mit
 * Stripe um. So laufen Tests und Strecke ohne echtes Stripe.
 */
import type { Rechnungsdaten } from '../../domain/abrechnung/steuer.ts';

/** Stand eines Abos beim Anbieter, auf das reduziert, was die Plattform braucht. */
export type AboStand = {
  id: string;
  kundeId: string;
  /** Stripe-Status: active, trialing, past_due, canceled, unpaid, incomplete … */
  status: string;
  /** `month` oder `year`. */
  intervall: string;
  plaetze: number;
  laufzeitEnde: Date | null;
  kuendigungZumEnde: boolean;
  /** Aus den Metadaten des Abos, beim Checkout gesetzt. */
  organisationId: string | null;
  testmodus: boolean;
  /** E7.5a: Stripe `collection_method` – `charge_automatically` oder `send_invoice` (Kauf auf Rechnung). */
  einzug: 'charge_automatically' | 'send_invoice';
};

/** Ein geprüftes Ereignis des Anbieters (Webhook). */
export type Ereignis = {
  id: string;
  typ: string;
  objekt: {
    id?: string;
    object?: string;
    customer?: string | null;
    subscription?: string | null;
    client_reference_id?: string | null;
    metadata?: Record<string, string> | null;
  };
};

export class EreignisUngueltig extends Error {
  constructor() {
    super('Ereignis nicht prüfbar');
    this.name = 'EreignisUngueltig';
  }
}

export interface Zahlungsdienst {
  readonly testmodus: boolean;
  /** Preis-ID zu einem Preisschlüssel (lookup_key), `null`, wenn es ihn nicht gibt. */
  preisId(schluessel: string): Promise<string | null>;
  /**
   * Legt den Kunden an oder aktualisiert ihn, mit Anschrift, USt-IdNr. und
   * Steuerfall (E7.4a); liefert die Kunden-ID. Bei Reverse Charge trägt jede
   * Rechnung den Hinweis dazu.
   */
  kunde(daten: {
    kundeId: string | null;
    rechnung: Rechnungsdaten;
    email: string | null;
    organisationId: string;
    /**
     * E7.5a: Bestellnummer auf allen Rechnungen dieses Kunden. `null` entfernt
     * sie, ohne Angabe bleibt sie, wie sie ist.
     */
    bestellnummer?: string | null;
  }): Promise<string>;
  /**
   * Startet den Checkout und liefert die Adresse dorthin. `steuersatzId`
   * (19 %) nur bei Kunden in Deutschland, bei Reverse Charge `null`.
   */
  checkout(daten: {
    kundeId: string;
    preisId: string;
    plaetze: number;
    organisationId: string;
    steuersatzId: string | null;
    erfolg: string;
    abbruch: string;
  }): Promise<string>;
  /** Adresse ins Kundenportal (Zahlart, Rechnungen, Plätze, Kündigung). */
  portal(daten: { kundeId: string; rueckkehr: string }): Promise<string>;
  /** Aktueller Stand eines Abos, frisch beim Anbieter gelesen. */
  abo(id: string): Promise<AboStand>;
  /** Prüft Signatur und Inhalt eines Webhooks; wirft `EreignisUngueltig`. */
  ereignis(rohtext: string, signatur: string): Ereignis;
}
