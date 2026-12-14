import { datenbank } from '../src/server/organisation/datenbank.ts';
import { kontotoken } from '../src/server/organisation/dienstkonto.ts';
import { hubKonto } from '../src/server/konto/einstellungen.ts';
import { kontoAbgleich } from '../src/server/konto/konto-abgleich.ts';
import { kontoAuskunft } from '../src/server/konto/konto-auskunft.ts';

/**
 * Ein Konto-Abgleich auf Zuruf, mit dem Code und den Werten des Hubs. Im
 * laufenden Hub kommt er alle sechs Stunden; darauf kann die Strecke nicht
 * warten. Gestartet aus `hub-konto-abgleich.spec.ts`:
 * `node --conditions=react-server --experimental-strip-types e2e-konto/abgleich-lauf.ts`
 * Gibt das Ergebnis als eine Zeile JSON aus.
 */
const db = datenbank();
const konto = hubKonto();
if (!db || !konto) throw new Error('DATABASE_URL oder die Werte aus hub.env fehlen.');
try {
  const auskunft = kontoAuskunft({
    aussteller: konto.aussteller,
    token: () => kontotoken(),
    fetchImpl: (adresse, init) => fetch(adresse, init),
  });
  const { fehler, ...ergebnis } = await kontoAbgleich(db, auskunft);
  console.log(JSON.stringify({ ...ergebnis, fehler: fehler.map(String) }));
} finally {
  await db.$disconnect();
}
