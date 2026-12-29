// Was beide Umfänge des Werkzeugs an der Datenbank brauchen: gelöschte Konten
// finden, jede Tabelle nach Werten durchsuchen, hinter sich aufräumen.
import { BEDENKZEIT_TAGE } from './regeln.mjs';

/** Geplanter Abbruch; die Meldung ist frei von Werten und darf ins Protokoll. */
export class Abbruch extends Error {}

/**
 * Alle Konten mit `user.removed`. Nicht dabei: Konten, die danach unter
 * derselben Kennung neu angelegt wurden (Runbook R7), die leben wieder.
 */
export async function geloeschteKonten(client) {
  const { rows } = await client.query(
    `SELECT g.instance_id AS instanz, g.aggregate_id AS kennung, g.geloescht_am,
            g.geloescht_am + make_interval(days => $1) AS faellig_ab,
            g.geloescht_am + make_interval(days => $1) <= now() AS faellig,
            bool_or(e.event_type IN ('user.human.added', 'user.human.selfregistered')) AS mensch,
            bool_or(e.event_type = 'user.machine.added') AS maschine
       FROM (SELECT instance_id, aggregate_id, max(sequence) AS folge, max(created_at) AS geloescht_am
               FROM eventstore.events2
              WHERE aggregate_type = 'user' AND event_type = 'user.removed'
              GROUP BY instance_id, aggregate_id) g
       JOIN eventstore.events2 e
         ON e.instance_id = g.instance_id AND e.aggregate_type = 'user' AND e.aggregate_id = g.aggregate_id
      GROUP BY g.instance_id, g.aggregate_id, g.geloescht_am
     HAVING NOT bool_or(e.sequence > g.folge AND e.event_type ~ '^user\\.(human\\.added|human\\.selfregistered|machine\\.added)$')
      ORDER BY g.geloescht_am`,
    [BEDENKZEIT_TAGE],
  );
  return rows;
}

export const EIGENE_SCHEMAS = `n.nspname NOT LIKE 'pg\\_%' AND n.nspname <> 'information_schema'`;

/**
 * Werte anderer Konten, in denen ein gesuchter nur als Teil vorkommt:
 * „johanna@firma.example“ enthält „anna@firma.example“. Erst nach dem Schwärzen
 * aufrufen, dann steht hier nichts mehr von der Person selbst. Was selbst
 * gesucht wird, ist nie dabei. Längste zuerst, weil sie sich enthalten können.
 */
async function laengereFremde(client, gesucht) {
  const { rows } = await client.query(
    `SELECT DISTINCT lower(wert) AS wert, length(wert) AS laenge
       FROM eventstore.events2 e
      CROSS JOIN LATERAL
            (VALUES (e.payload->>'userName'), (e.payload->>'email'), (e.payload->>'phone')) w(wert)
      WHERE e.aggregate_type = 'user'
        AND EXISTS (SELECT 1 FROM unnest($1::text[]) m WHERE position(lower(m) IN lower(wert)) > 0)
        AND NOT EXISTS (SELECT 1 FROM unnest($1::text[]) m WHERE lower(m) = lower(wert))
      ORDER BY laenge DESC`,
    [gesucht],
  );
  return rows.map((zeile) => zeile.wert);
}

/** SQL für `text` ohne die Werte ab $2. Das Leerzeichen hält die Nachbarn getrennt. */
const ohneFremde = (text, fremde) =>
  fremde.reduce((ausdruck, _wert, i) => `replace(${ausdruck}, $${i + 2}, ' ')`, `lower(${text})`);

/** Durchsucht jede Tabelle nach den Merkmalen. Liefert `{ 'schema.tabelle': Zeilen }`. */
export async function reste(client, gesucht) {
  if (gesucht.length === 0) return {};
  const fremde = await laengereFremde(client, gesucht);
  const { rows: tabellen } = await client.query(
    `SELECT format('%I.%I', n.nspname, c.relname) AS name
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind = 'r' AND ${EIGENE_SCHEMAS} ORDER BY 1`,
  );
  const gefunden = {};
  for (const { name } of tabellen) {
    const { rows } = await client.query(
      `SELECT count(*)::int AS anzahl FROM ${name} t
        WHERE EXISTS (SELECT 1 FROM unnest($1::text[]) m
                       WHERE position(lower(m) IN ${ohneFremde('to_jsonb(t)::text', fremde)}) > 0)`,
      [gesucht, ...fremde],
    );
    if (rows[0].anzahl > 0) gefunden[name] = rows[0].anzahl;
  }
  return gefunden;
}

/**
 * Entfernt die alten Fassungen der geänderten Zeilen aus den Dateien der
 * Datenbank und rechnet die Statistik neu: Postgres merkt sich dort
 * Beispielwerte je Spalte (pg_stats), auch aus `payload`.
 */
export async function raeumeAuf(client, gesucht, tabellen) {
  // VACUUM FULL sperrt die Tabelle für Sekunden; kommt es nicht dran, bricht es ab.
  await client.query(`SET lock_timeout = '15s'`);
  for (const tabelle of ['eventstore.events2', ...tabellen]) {
    await client.query(`VACUUM (FULL) ${tabelle}`);
  }
  await client.query('VACUUM (ANALYZE)');
  // ANALYZE lässt die alte Statistik stehen, wenn eine Tabelle inzwischen leer ist.
  await client.query(
    `WITH leer AS (
       SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relkind = 'r' AND c.reltuples = 0 AND ${EIGENE_SCHEMAS})
     DELETE FROM pg_catalog.pg_statistic
      WHERE starelid IN (SELECT oid FROM leer
                          UNION SELECT i.indexrelid FROM pg_index i JOIN leer ON leer.oid = i.indrelid)`,
  );
  const fremde = await laengereFremde(client, gesucht);
  const werte = `concat_ws(' ', most_common_vals::text, histogram_bounds::text, most_common_elems::text)`;
  const { rows } = await client.query(
    `SELECT count(*)::int AS anzahl FROM pg_stats
      WHERE EXISTS (SELECT 1 FROM unnest($1::text[]) m
                     WHERE position(lower(m) IN ${ohneFremde(werte, fremde)}) > 0)`,
    [gesucht, ...fremde],
  );
  if (rows[0].anzahl > 0) throw new Abbruch(`Reste in pg_stats: ${rows[0].anzahl}`);
}
