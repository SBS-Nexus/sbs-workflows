import 'server-only';
import * as oidc from 'openid-client';
import { hubKonto } from '../konto/einstellungen.ts';

/**
 * E5.2 — Diensttoken der Plattform für die Team-Quelle der Apps und den
 * Abgleich ihrer Konten (E05B, `../konto/app-abgleich.ts`).
 *
 * Das Maschinenkonto `lernpfade-plattform` im gemeinsamen Konto holt sich per
 * Client Credentials ein JWT; die Apps prüfen dessen `sub`
 * (`AUTH_PLATTFORM_SUB`). Werte: `PLATTFORM_CLIENT_ID` und
 * `PLATTFORM_CLIENT_SECRET`, beide oder keiner; ohne sie gibt es keinen
 * Teamstand. Das Token bleibt im Speicher des Prozesses, bis es bald abläuft.
 *
 * Zwei Token, streng getrennt: Das erste (`diensttoken`) geht an die Apps und öffnet
 * die Schnittstelle des Kontos nicht, denn ihm fehlt dessen Zielgruppe. Das für
 * das Konto (`kontotoken`) hat sie, geht nur dorthin und braucht dort die Rolle
 * ORG_OWNER_VIEWER (konto/einrichtung/einrichten.mjs). Sonst könnte eine App
 * mit dem Token, das sie bekommt, alle Konten lesen.
 */

const SCOPE_APPS = 'openid';
/** Mit der Zielgruppe der ZITADEL-Schnittstelle; ohne sie antwortet das Konto 401. */
const SCOPE_KONTO = 'openid urn:zitadel:iam:org:project:id:zitadel:aud';

type Zwischenspeicher = { token: string; gueltigBis: number; schluessel: string };
const gespeichert = new Map<string, Zwischenspeicher>();
let entdeckt: { schluessel: string; konfiguration: Promise<oidc.Configuration> } | null = null;

export function dienstkontoEingerichtet(): boolean {
  return Boolean(hubKonto() && process.env.PLATTFORM_CLIENT_ID?.trim() && process.env.PLATTFORM_CLIENT_SECRET);
}

function konfiguration(aussteller: string, clientId: string, secret: string): Promise<oidc.Configuration> {
  const schluessel = `${aussteller}|${clientId}`;
  if (entdeckt?.schluessel === schluessel) return entdeckt.konfiguration;
  const unverschluesselt = new URL(aussteller).protocol === 'http:';
  const neu = oidc
    .discovery(new URL(aussteller), clientId, undefined, oidc.ClientSecretBasic(secret), {
      timeout: 10,
      ...(unverschluesselt ? { execute: [oidc.allowInsecureRequests] } : {}),
    })
    .catch((fehler: unknown) => {
      entdeckt = null;
      throw fehler;
    });
  entdeckt = { schluessel, konfiguration: neu };
  return neu;
}

async function tokenFuer(scope: string, jetzt: number): Promise<string | null> {
  const konto = hubKonto();
  const clientId = process.env.PLATTFORM_CLIENT_ID?.trim();
  const secret = process.env.PLATTFORM_CLIENT_SECRET;
  if (!konto || !clientId || !secret) return null;
  const schluessel = `${konto.aussteller}|${clientId}`;
  const vorhanden = gespeichert.get(scope);
  if (vorhanden?.schluessel === schluessel && vorhanden.gueltigBis - 60_000 > jetzt) return vorhanden.token;

  const config = await konfiguration(konto.aussteller, clientId, secret);
  const antwort = await oidc.clientCredentialsGrant(config, { scope });
  gespeichert.set(scope, {
    token: antwort.access_token,
    gueltigBis: jetzt + (antwort.expiresIn() ?? 300) * 1000,
    schluessel,
  });
  return antwort.access_token;
}

/** Token für Team-Quelle und Abgleich der Apps oder `null`, wenn das Dienstkonto nicht eingerichtet ist. */
export function diensttoken(jetzt = Date.now()): Promise<string | null> {
  return tokenFuer(SCOPE_APPS, jetzt);
}

/** Token für die Schnittstelle des gemeinsamen Kontos selbst; nie an eine App geben. */
export function kontotoken(jetzt = Date.now()): Promise<string | null> {
  return tokenFuer(SCOPE_KONTO, jetzt);
}
