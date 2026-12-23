// Codes einer Authenticator-App für die Testkonten.
import { createHmac } from 'node:crypto';

/** Base32 nach RFC 4648, wie ZITADEL den TOTP-Schlüssel ausgibt. */
function base32(text) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let wert = 0;
  const bytes = [];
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

/** TOTP nach RFC 6238: SHA-1, 30 Sekunden, sechs Stellen. */
export function totp(geheimnis, zeit = Date.now()) {
  const zaehler = Buffer.alloc(8);
  zaehler.writeBigUInt64BE(BigInt(Math.floor(zeit / 30000)));
  const h = createHmac('sha1', base32(geheimnis)).update(zaehler).digest();
  const o = h[h.length - 1] & 15;
  const zahl = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(zahl % 1_000_000).padStart(6, '0');
}
