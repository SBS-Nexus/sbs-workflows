#!/usr/bin/env node
// Schwärzt gelöschte Konten im Ereignisspeicher von ZITADEL (v4.20.5).
//
// ZITADEL hängt beim Löschen nur das Ereignis `user.removed` an. Alle früheren
// Ereignisse behalten Namen, Adresse, Passwort-Hash und Angaben zum Gerät, und
// einen eingebauten Weg, sie zu entfernen, gibt es nicht. Dieses Werkzeug
// ändert deshalb `payload` in eventstore.events2, aber nur bei Personen, die
// seit mindestens 14 Tagen gelöscht sind. Zeilen, Ereignisarten, Reihenfolge
// und Zeitpunkte bleiben, ebenso alle Ereignisse anderer Konten.
//
//   SCHWAERZUNG_DB=postgresql://… node konto/schwaerzung/schwaerzen.mjs
//   SCHWAERZUNG_DB=postgresql://… node konto/schwaerzung/schwaerzen.mjs \
//     --modus schwaerzen --erwartet <Zahl aus der Probe>
//
// `probe` ist der Standard: liest nur und zählt. `schwaerzen` verlangt die Zahl
// der offenen Personen aus der Probe und bricht ab, wenn sie nicht stimmt. Für
// den Railway-Job gehen auch SCHWAERZUNG_MODUS und SCHWAERZUNG_ERWARTET.
//
// Ausgabe: nur Zahlen, Tabellennamen und Namen von Angaben, nie Werte oder
// Kennungen. Ende 0: alles in Ordnung. Ende 1: etwas verlangt einen Blick, der
// Bericht nennt es. Ablauf und Zuständigkeit: docs/betrieb/RUNBOOKS.md, R8.
import { parseArgs } from 'node:util';
import pg from 'pg';
import {
  BEDENKZEIT_TAGE,
  OhneRegel,
  PLATZHALTER,
  anmeldenamen,
  merkmale,
  neuerKontext,
  schwaerze,
} from './regeln.mjs';

/** Geplanter Abbruch; die Meldung ist frei von Werten und darf ins Protokoll. */
class Abbruch extends Error {}

const { values: arg } = parseArgs({
  options: {
    modus: { type: 'string', default: process.env.SCHWAERZUNG_MODUS || 'probe' },
    erwartet: { type: 'string', default: process.env.SCHWAERZUNG_ERWARTET },
  },
});

// --- Wer ist gemeint? ---------------------------------------------------------

/**
 * Alle Konten mit `user.removed`. Nicht dabei: Konten, die danach unter
 * derselben Kennung neu angelegt wurden (Runbook R7), die leben wieder.
 */
async function geloeschteKonten(client) {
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

// --- Was gehört zu einer Person? ----------------------------------------------

// Außer dem Konto selbst: ihre Sitzungen, Token und Anmeldeanfragen. Eine
// abgebrochene Anmeldung ist mit niemandem verknüpft. Sie gehört zur Person,
// wenn ihre Adresse darin steht; trägt inzwischen ein anderes Konto dieselbe
// Adresse, nur aus der Zeit vor der Löschung.
const ZUGEHOERIG = `
  SELECT aggregate_type, aggregate_id FROM eventstore.events2
   WHERE instance_id = $1
     AND ((aggregate_type = 'session' AND event_type = 'session.user.checked' AND payload->>'userID' = $2)
       OR (aggregate_type = 'oidc_session' AND event_type = 'oidc_session.added' AND payload->>'userID' = $2)
       OR (aggregate_type = 'auth_request' AND event_type = 'auth_request.session.linked' AND payload->>'user_id' = $2)
       OR (aggregate_type = 'auth_request' AND event_type = 'auth_request.added'
           AND (payload->>'hint_user_id' = $2
             OR lower(payload->>'login_hint') IN (SELECT lower(n) FROM unnest($3::text[]) n)
             OR (created_at <= $5 AND lower(payload->>'login_hint') IN (SELECT lower(n) FROM unnest($4::text[]) n)))))
  UNION SELECT 'user', $2`;

// Anmeldewege, die Lernpfade nicht nutzt und für die es keine Regeln gibt.
const FREMDE_WEGE = ['device_auth', 'idpintent', 'saml_request', 'saml_session'];

// Weitere Tabellen. `p` trägt die Instanz, die Person und alle zugehörigen
// Kennungen. Ohne `setze` löscht das Werkzeug die Zeile.
const WEITERE = [
  {
    // Bleibt nach abgebrochenen Anmeldungen stehen.
    tabelle: 'projections.auth_requests',
    wo: 't.instance_id = p.instanz AND t.id = ANY(p.kennungen) AND (t.login_hint IS NOT NULL OR t.ui_locales IS NOT NULL)',
    setze: 'login_hint = NULL, ui_locales = NULL',
  },
  {
    // Der Fehlertext kann Werte aus dem Ereignis nennen.
    tabelle: 'projections.failed_events2',
    wo: `t.instance_id = p.instanz AND t.aggregate_id = ANY(p.kennungen) AND t.error <> '${PLATZHALTER}'`,
    setze: `error = '${PLATZHALTER}'`,
  },
  {
    // Erledigte Mails und Meldungen an die Apps; ZITADEL löscht sie sonst nach 1 bis 7 Tagen.
    tabelle: 'queue.river_job',
    wo: `t.args->'aggregate'->>'instanceId' = p.instanz
         AND (t.args->'aggregate'->>'id' = ANY(p.kennungen) OR t.args->>'userID' = p.person)
         AND t.state IN ('completed', 'cancelled', 'discarded')`,
  },
  {
    // Löscht ZITADEL schon mit dem Konto. Bliebe einer stehen, wäre die Adresse für immer vergeben.
    tabelle: 'eventstore.unique_constraints',
    wo: `t.instance_id = p.instanz AND 'user:' || p.person = ANY(t.owners)`,
  },
  {
    tabelle: 'system.assets',
    wo: `t.instance_id = p.instanz AND starts_with(t.name, 'users/' || p.person || '/')`,
  },
];
const PERSON_CTE =
  'WITH p AS (SELECT $1::text AS instanz, $2::text AS person, $3::text[] AS kennungen)';

/**
 * Behält nur Werte, die kein anderes Konto trägt. Wer sich nach der Löschung
 * mit derselben Adresse neu registriert, soll unberührt bleiben.
 */
async function nurEigene(client, person, gesucht) {
  const { rows } = await client.query(
    `SELECT m FROM unnest($3::text[]) m
      WHERE NOT EXISTS (
        SELECT 1 FROM eventstore.events2 e
         WHERE e.instance_id = $1 AND e.aggregate_type = 'user' AND e.aggregate_id <> $2
           AND lower(m) IN (lower(e.payload->>'userName'), lower(e.payload->>'email'), lower(e.payload->>'phone')))`,
    [person.instanz, person.kennung, gesucht],
  );
  return rows.map((zeile) => zeile.m);
}

/** Sucht alles zu einer Person zusammen und rechnet aus, was zu ändern ist. Schreibt nichts. */
async function plane(client, person) {
  const hindernisse = [];
  const eigene = await client.query(
    `SELECT payload FROM eventstore.events2
      WHERE instance_id = $1 AND aggregate_type = 'user' AND aggregate_id = $2 AND payload IS NOT NULL`,
    [person.instanz, person.kennung],
  );
  const namen = eigene.rows.flatMap((zeile) => anmeldenamen(zeile.payload));

  const { rows: ereignisse } = await client.query(
    `SELECT e.aggregate_type AS aggregat, e.aggregate_id AS id, e.sequence::text AS folge,
            e.event_type AS art, e.payload AS inhalt
       FROM eventstore.events2 e
       JOIN (${ZUGEHOERIG}) z ON z.aggregate_type = e.aggregate_type AND z.aggregate_id = e.aggregate_id
      WHERE e.instance_id = $1
      ORDER BY e.position, e.in_tx_order`,
    [
      person.instanz,
      person.kennung,
      await nurEigene(client, person, namen),
      namen,
      person.geloescht_am,
    ],
  );

  const kontext = neuerKontext(person.kennung);
  const aenderungen = [];
  for (const ereignis of ereignisse) {
    try {
      const aenderung = schwaerze(ereignis.art, ereignis.inhalt, kontext);
      if (aenderung) aenderungen.push({ ...ereignis, ...aenderung });
    } catch (fehler) {
      if (!(fehler instanceof OhneRegel)) throw fehler;
      hindernisse.push(`ohne Regel: ${fehler.message}`);
    }
  }

  const werte = [person.instanz, person.kennung, [...new Set(ereignisse.map((e) => e.id))]];
  const weitere = {};
  for (const { tabelle, wo } of WEITERE) {
    const { rows } = await client.query(
      `${PERSON_CTE} SELECT count(*)::int AS anzahl FROM ${tabelle} t, p WHERE ${wo}`,
      werte,
    );
    weitere[tabelle] = rows[0].anzahl;
  }

  const { rows: sperren } = await client.query(
    `${PERSON_CTE}
     SELECT 'nicht genutzter Anmeldeweg: ' || t.aggregate_type AS grund
       FROM eventstore.events2 t, p
      WHERE t.instance_id = p.instanz AND t.aggregate_type = ANY($4::text[])
        AND position(p.person IN t.payload::text) > 0
     UNION ALL
     SELECT 'offener Auftrag in queue.river_job'
       FROM queue.river_job t, p
      WHERE t.args->'aggregate'->>'instanceId' = p.instanz
        AND (t.args->'aggregate'->>'id' = ANY(p.kennungen) OR t.args->>'userID' = p.person)
        AND t.state NOT IN ('completed', 'cancelled', 'discarded')
     UNION ALL
     SELECT 'Zeile in eventstore.fields'
       FROM eventstore.fields t, p
      WHERE t.instance_id = p.instanz
        AND ((t.aggregate_type = 'user' AND t.aggregate_id = p.person)
          OR (t.object_type = 'user' AND t.object_id = p.person))`,
    [...werte, FREMDE_WEGE],
  );
  hindernisse.push(...sperren.map((zeile) => zeile.grund));

  return {
    aenderungen,
    weitere,
    werte,
    hindernisse,
    merkmale: [...new Set(ereignisse.flatMap((e) => merkmale(e.inhalt)))],
    offen: aenderungen.length > 0 || Object.values(weitere).some((anzahl) => anzahl > 0),
  };
}

// --- Schreiben und nachsehen ---------------------------------------------------

const EIGENE_SCHEMAS = `n.nspname NOT LIKE 'pg\\_%' AND n.nspname <> 'information_schema'`;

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
async function reste(client, gesucht) {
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

/** Schwärzt eine Person in einer Transaktion; findet die Restsuche etwas, bleibt alles beim Alten. */
async function schwaerzePerson(client, person) {
  await client.query('BEGIN');
  try {
    // Noch einmal planen: Zwischen Zählung und Transaktion kann etwas dazugekommen sein.
    const plan = await plane(client, person);
    if (plan.hindernisse.length > 0) throw new Abbruch(plan.hindernisse[0]);
    for (const { aggregat, id, folge, weg, ersatz } of plan.aenderungen) {
      const { rowCount } = await client.query(
        `UPDATE eventstore.events2 SET payload = (payload - $5::text[]) || $6::jsonb
          WHERE instance_id = $1 AND aggregate_type = $2 AND aggregate_id = $3 AND sequence = $4::bigint`,
        [person.instanz, aggregat, id, folge, weg, JSON.stringify(ersatz)],
      );
      if (rowCount !== 1) throw new Abbruch('Ereignis nicht eindeutig');
    }
    for (const { tabelle, wo, setze } of WEITERE) {
      if (plan.weitere[tabelle] === 0) continue;
      await client.query(
        setze
          ? `${PERSON_CTE} UPDATE ${tabelle} t SET ${setze} FROM p WHERE ${wo}`
          : `${PERSON_CTE} DELETE FROM ${tabelle} t USING p WHERE ${wo}`,
        plan.werte,
      );
    }
    const gesucht = await nurEigene(client, person, plan.merkmale);
    const uebrig = await reste(client, gesucht);
    if (Object.keys(uebrig).length > 0) {
      throw new Abbruch(`Reste gefunden, nichts geändert: ${JSON.stringify(uebrig)}`);
    }
    await client.query('COMMIT');
    return { gesucht, mehrfach: plan.merkmale.length - gesucht.length };
  } catch (fehler) {
    await client.query('ROLLBACK');
    throw fehler;
  }
}

/**
 * Entfernt die alten Fassungen der geänderten Zeilen aus den Dateien der
 * Datenbank und rechnet die Statistik neu: Postgres merkt sich dort
 * Beispielwerte je Spalte (pg_stats), auch aus `payload`.
 */
async function raeumeAuf(client, gesucht) {
  // VACUUM FULL sperrt die Tabelle für Sekunden; kommt es nicht dran, bricht es ab.
  await client.query(`SET lock_timeout = '15s'`);
  for (const tabelle of ['eventstore.events2', ...WEITERE.map((w) => w.tabelle)]) {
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

// --- Ablauf ---------------------------------------------------------------------

async function laufe(client) {
  const konten = await geloeschteKonten(client);
  const personen = konten.filter((konto) => konto.mensch);
  const faellig = personen.filter((person) => person.faellig);
  const wartend = personen.filter((person) => !person.faellig);

  const hindernisse = {};
  const merke = (grund) => (hindernisse[grund] = (hindernisse[grund] ?? 0) + 1);
  const offen = [];
  const ereignisse = { user: 0, session: 0, oidc_session: 0, auth_request: 0 };
  const weitere = Object.fromEntries(WEITERE.map((w) => [w.tabelle, 0]));
  for (const konto of konten) {
    if (!konto.mensch && !konto.maschine) merke('Konto ohne bekanntes Anlageereignis');
  }
  for (const person of faellig) {
    const plan = await plane(client, person);
    plan.hindernisse.forEach(merke);
    if (plan.offen) offen.push(person);
    for (const { aggregat } of plan.aenderungen) ereignisse[aggregat] += 1;
    for (const [tabelle, anzahl] of Object.entries(plan.weitere)) weitere[tabelle] += anzahl;
  }

  const bericht = {
    modus: arg.modus,
    zeitpunkt: new Date().toISOString(),
    bedenkzeitTage: BEDENKZEIT_TAGE,
    personen: {
      geloescht: personen.length,
      inBedenkzeit: wartend.length,
      bereitsGeschwaerzt: faellig.length - offen.length,
      offen: offen.length,
    },
    naechsteFaelligkeit: wartend[0]?.faellig_ab.toISOString() ?? null,
    zuAendern: { ereignisse, ...weitere },
    hindernisse,
  };
  if (Object.keys(hindernisse).length > 0) {
    return { bericht: { ...bericht, ergebnis: 'angehalten, nichts geändert' }, gut: false };
  }
  if (arg.modus === 'probe') return { bericht: { ...bericht, ergebnis: 'nur gezählt' }, gut: true };

  if (Number(arg.erwartet) !== offen.length) {
    return {
      bericht: {
        ...bericht,
        ergebnis: `erwartet ${arg.erwartet}, offen ${offen.length}: nichts geändert`,
      },
      gut: false,
    };
  }
  await client.query('COMMIT'); // Ende der nur lesenden Transaktion
  const gesucht = [];
  let mehrfach = 0;
  let fertig = 0;
  try {
    for (const person of offen) {
      const einzeln = await schwaerzePerson(client, person);
      gesucht.push(...einzeln.gesucht);
      mehrfach += einzeln.mehrfach;
      fertig += 1;
    }
    // Auch bei 0 offenen: So lässt sich ein abgebrochenes Aufräumen nachholen.
    await raeumeAuf(client, gesucht);
  } catch (fehler) {
    const grund =
      fehler instanceof Abbruch ? fehler.message : `Datenbankfehler ${fehler.code ?? ''}`;
    return {
      bericht: {
        ...bericht,
        ergebnis: `${fertig} von ${offen.length} geschwärzt, dann Abbruch`,
        grund,
      },
      gut: false,
    };
  }
  return {
    bericht: {
      ...bericht,
      ergebnis: `${fertig} geschwärzt, keine Reste`,
      auchVonAnderemKontoBenutzt: mehrfach,
    },
    gut: true,
  };
}

async function start() {
  if (!['probe', 'schwaerzen'].includes(arg.modus)) {
    throw new Abbruch('--modus ist probe oder schwaerzen');
  }
  if (arg.modus === 'schwaerzen' && !/^\d+$/.test(arg.erwartet ?? '')) {
    throw new Abbruch('--erwartet fehlt: die Zahl der offenen Personen aus der Probe');
  }
  if (!process.env.SCHWAERZUNG_DB) throw new Abbruch('SCHWAERZUNG_DB fehlt');

  const client = new pg.Client({
    connectionString: process.env.SCHWAERZUNG_DB,
    application_name: 'konto-schwaerzung',
  });
  await client.connect();
  try {
    const sperre = await client.query(
      `SELECT pg_try_advisory_lock(hashtext('konto-schwaerzung')) AS frei`,
    );
    if (!sperre.rows[0].frei) throw new Abbruch('Es läuft schon eine Schwärzung');
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    return await laufe(client);
  } finally {
    await client.end();
  }
}

try {
  const { bericht, gut } = await start();
  console.log(JSON.stringify(bericht, null, 2));
  process.exitCode = gut ? 0 : 1;
} catch (fehler) {
  // Meldungen der Datenbank können Werte nennen; deshalb nur der Fehlercode.
  console.error(
    `FEHLER ${fehler instanceof Abbruch ? fehler.message : `${fehler.name} ${fehler.code ?? ''}`}`,
  );
  process.exitCode = 1;
}
