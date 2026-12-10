/**
 * E7.3b — Mailversand des Hubs über die HTTPS-Schnittstelle von Scaleway TEM.
 *
 * Railway Hobby sperrt ausgehendes SMTP; deshalb dieselbe Schnittstelle wie
 * `konto/mail`. Der Schlüssel kommt als Railway-Verweis auf den Dienst
 * konto-mail (Richtlinie: nur Mails senden, nur Projekt lernpfade). Ohne
 * Schlüssel ist der Versand aus – Hinweise auf der Seite gibt es trotzdem.
 *
 * Adressen und Inhalte erscheinen in keinem Protokoll.
 */
import { ANBIETER } from '../../lib/rechtliches.ts';

export type Mail = {
  an: string;
  name?: string;
  betreff: string;
  text: string;
  html: string;
  /** E7.5a: Antwortadresse dieser Mail, sonst die aus der Konfiguration. */
  antwortAn?: string;
};
export type VersandErgebnis = { ok: true } | { ok: false; status: number };

export interface MailVersand {
  senden(mail: Mail): Promise<VersandErgebnis>;
}

export type VersandKonfig = {
  schluessel: string;
  projekt: string;
  region: string;
  absender: string;
  absenderName: string;
  antwortAn: string;
};

export function versandKonfigAus(env: Record<string, string | undefined>): VersandKonfig | null {
  const schluessel = env.SCW_SECRET_KEY?.trim();
  const projekt = env.SCW_PROJECT_ID?.trim();
  if (!schluessel || !projekt) return null;
  return {
    schluessel,
    projekt,
    region: env.SCW_REGION?.trim() || 'fr-par',
    absender: env.MAIL_FROM?.trim() || 'info@lernpfade.net',
    absenderName: env.MAIL_FROM_NAME?.trim() || 'Lernpfade',
    // Der freigegebene Text sagt „Antworte einfach auf diese E-Mail“ – Antworten landen beim Anbieter.
    antwortAn: env.MAIL_REPLY_TO?.trim() || ANBIETER.email,
  };
}

export function scalewayVersand(konfig: VersandKonfig, abrufen: typeof fetch = fetch): MailVersand {
  return {
    async senden(mail) {
      const antwort = await abrufen(
        `https://api.scaleway.com/transactional-email/v1alpha1/regions/${konfig.region}/emails`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-auth-token': konfig.schluessel },
          body: JSON.stringify({
            from: { email: konfig.absender, name: konfig.absenderName },
            to: [mail.name ? { email: mail.an, name: mail.name } : { email: mail.an }],
            subject: mail.betreff,
            text: mail.text,
            html: mail.html,
            project_id: konfig.projekt,
            additional_headers: [{ key: 'Reply-To', value: mail.antwortAn ?? konfig.antwortAn }],
          }),
          signal: AbortSignal.timeout(10_000),
        },
      );
      return antwort.ok ? { ok: true } : { ok: false, status: antwort.status };
    },
  };
}
