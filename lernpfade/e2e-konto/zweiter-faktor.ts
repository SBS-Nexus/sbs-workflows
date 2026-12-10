import { createHmac } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import { anmeldenBeimKonto, fuelleAus } from './konto';

/**
 * E5.1: Testkonto mit Authenticator-App (konto/pruefung/testkonten.mjs). Nur
 * im Hub; die bytegleiche Vertragskopie `konto.ts` bleibt unberührt.
 */
export interface KontoMitZweitemFaktor {
  email: string;
  passwort: string;
  userId: string;
  totpGeheimnis: string;
}

/**
 * `zweiFaktoren` verwaltet in den Strecken als Admin; `lehrkraft` (E08B) ist
 * ein zweites Konto mit Authenticator-App für die Rolle Lehrkraft, denn auch
 * Lehrkräfte brauchen den zweiten Faktor.
 */
export function kontoMitZweitemFaktor(
  welches: 'zweiFaktoren' | 'lehrkraft' = 'zweiFaktoren',
): KontoMitZweitemFaktor {
  const dir = process.env.KONTO_E2E_DIR;
  if (!dir) throw new Error('KONTO_E2E_DIR fehlt.');
  const konten = JSON.parse(readFileSync(path.join(dir, 'testkonten.json'), 'utf8')) as Partial<
    Record<'zweiFaktoren' | 'lehrkraft', KontoMitZweitemFaktor>
  >;
  const konto = konten[welches];
  if (!konto) throw new Error(`testkonten.json ohne Konto „${welches}“ (starte.sh neu ausführen).`);
  return konto;
}

function base32(text: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let wert = 0;
  const bytes: number[] = [];
  for (const zeichen of text.replace(/=+$/, '').toUpperCase()) {
    const i = alphabet.indexOf(zeichen);
    if (i < 0) continue;
    wert = (wert << 5) | i;
    bits += 5;
    if (bits >= 8) {
      bytes.push((wert >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** TOTP nach RFC 6238 (SHA-1, 30 Sekunden, sechs Stellen), wie in testkonten.mjs. */
export function totp(geheimnis: string, zeit = Date.now()): string {
  const zaehler = Buffer.alloc(8);
  zaehler.writeBigUInt64BE(BigInt(Math.floor(zeit / 30_000)));
  const h = createHmac('sha1', base32(geheimnis)).update(zaehler).digest();
  const o = h[h.length - 1]! & 15;
  const zahl = ((h[o]! & 127) << 24) | (h[o + 1]! << 16) | (h[o + 2]! << 8) | h[o + 3]!;
  return String(zahl % 1_000_000).padStart(6, '0');
}

/**
 * Zuletzt genutztes 30-Sekunden-Fenster je Schlüssel. ZITADEL nimmt einen Code
 * nur einmal an (Schutz vor Wiederholung); eine zweite Anmeldung im selben
 * Fenster wartet deshalb wie eine echte Authenticator-App auf den nächsten Code.
 *
 * Gemerkt wird in einer Datei neben testkonten.json, nicht im Speicher:
 * Playwright startet nach einem Fehlschlag einen neuen Worker, und mit ihm
 * ginge das Wissen verloren. Die nächste Strecke schickte dann denselben Code
 * ein zweites Mal (CI zu #156: hub-abo, dann Fehlschlag, dann hub-domain).
 */
function fensterDatei(): string {
  const dir = process.env.KONTO_E2E_DIR;
  if (!dir) throw new Error('KONTO_E2E_DIR fehlt.');
  return path.join(dir, 'totp-fenster.json');
}

function gemerkteFenster(): Record<string, number> {
  try {
    return JSON.parse(readFileSync(fensterDatei(), 'utf8')) as Record<string, number>;
  } catch {
    return {};
  }
}

async function frischerCode(page: Page, geheimnis: string): Promise<string> {
  const fenster = Math.floor(Date.now() / 30_000);
  const letztes = gemerkteFenster()[geheimnis];
  if (letztes !== undefined && fenster <= letztes) {
    await page.waitForTimeout((letztes + 1) * 30_000 - Date.now() + 500);
  }
  const jetzt = Date.now();
  writeFileSync(
    fensterDatei(),
    JSON.stringify({ ...gemerkteFenster(), [geheimnis]: Math.floor(jetzt / 30_000) }),
  );
  return totp(geheimnis, jetzt);
}

/** Adresse, Passwort und Code aus der Authenticator-App. */
export async function anmeldenMitZweitemFaktor(page: Page, konto: KontoMitZweitemFaktor): Promise<void> {
  await anmeldenBeimKonto(page, konto);
  const titel = page.getByRole('heading', { level: 1 });
  await expect(titel).toHaveText(/Code eingeben|Bestätige, dass du es bist/);
  if ((await titel.textContent())?.includes('Bestätige')) {
    await page.getByRole('button', { name: /Authenticator-App/ }).click();
    await expect(titel).toHaveText('Code eingeben');
  }
  await fuelleAus(page.getByLabel('Code', { exact: true }), await frischerCode(page, konto.totpGeheimnis));
  const bestaetigen = page.getByRole('button', { name: 'Bestätigen' });
  await expect(bestaetigen).toBeEnabled();
  await bestaetigen.click();
}
