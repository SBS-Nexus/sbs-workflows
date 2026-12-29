import { datenbank } from '../src/server/organisation/datenbank.ts';
import { appAbgleich, eingerichteteApps } from '../src/server/konto/app-abgleich.ts';
import { auskunftDesHubs, kontoAbgleich } from '../src/server/konto/konto-abgleich.ts';

/**
 * Ein Konto-Abgleich auf Zuruf, mit dem Code und den Werten des Hubs. Im
 * laufenden Hub kommt er alle sechs Stunden; darauf kann die Strecke nicht
 * warten. Gestartet aus `hub-konto-abgleich.spec.ts`:
 * `node --conditions=react-server --experimental-strip-types e2e-konto/abgleich-lauf.ts [apps]`
 * Ohne Angabe gleicht er die Mitgliedschaften ab, mit `apps` die Konten in den
 * Apps. Gibt das Ergebnis als eine Zeile JSON aus.
 */
const auskunft = auskunftDesHubs('Abgleich auf Zuruf');
if (!auskunft) throw new Error('Die Werte aus hub.env fehlen.');

if (process.argv[2] === 'apps') {
  const { fehler, ...ergebnis } = await appAbgleich(eingerichteteApps(), auskunft);
  console.log(JSON.stringify({ ...ergebnis, fehler: fehler.map((f) => `${f.app}: ${String(f.fehler)}`) }));
} else {
  const db = datenbank();
  if (!db) throw new Error('DATABASE_URL fehlt.');
  try {
    const { fehler, ...ergebnis } = await kontoAbgleich(db, auskunft);
    console.log(JSON.stringify({ ...ergebnis, fehler: fehler.map(String) }));
  } finally {
    await db.$disconnect();
  }
}
