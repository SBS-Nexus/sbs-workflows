// Umfang „bestand“: alte Angaben bestehender Konten nach Ablauf ihrer Frist.
// Was darunter fällt und ab wann, steht in fristen.mjs; hier geschieht das Lesen
// und Schreiben. Aufgerufen wird es über schwaerzen.mjs.
import { Abbruch, EIGENE_SCHEMAS, geloeschteKonten, reste, raeumeAuf } from './datenbank.mjs';
import {
  ANGABEN_MIT_FRIST,
  FRISTEN_TAGE,
  HASH_ARTEN,
  Unklar,
  anfragefrist,
  ersetzteHashes,
  faellig,
  kuerze,
  pruefeBestand,
  sitzungsfrist,
  tokenfrist,
} from './fristen.mjs';
import { OhneRegel, PLATZHALTER } from './regeln.mjs';

// --- Weitere Tabellen -----------------------------------------------------------

// `p` trägt die fälligen Ereignisse. Ohne `setze` löscht das Werkzeug die Zeile.
const ERLEDIGT = `t.state IN ('completed', 'cancelled', 'discarded')`;
const AUFTRAG_ZUM_EREIGNIS = `t.args->'aggregate'->>'instanceId' = p.instanz
  AND t.args->'aggregate'->>'type' = p.aggregat AND t.args->'aggregate'->>'id' = p.id
  AND t.args->>'sequence' = p.folge`;
const WEITERE = [
  {
    // Nach einer Abmeldung löscht ZITADEL die Zeile, nach einem Ablauf bleibt sie stehen.
    tabelle: 'projections.sessions8',
    wo: `p.aggregat = 'session' AND t.instance_id = p.instanz AND t.id = p.id
         AND num_nonnulls(t.user_agent_fingerprint_id, t.user_agent_ip, t.user_agent_description, t.user_agent_header) > 0`,
    setze:
      'user_agent_fingerprint_id = NULL, user_agent_ip = NULL, user_agent_description = NULL, user_agent_header = NULL',
  },
  {
    tabelle: 'projections.auth_requests',
    wo: `p.aggregat = 'auth_request' AND t.instance_id = p.instanz AND t.id = p.id AND t.login_hint IS NOT NULL`,
    setze: 'login_hint = NULL',
  },
  {
    // Der Fehlertext kann Werte aus dem Ereignis nennen.
    tabelle: 'projections.failed_events2',
    wo: `t.instance_id = p.instanz AND t.aggregate_type = p.aggregat AND t.aggregate_id = p.id
         AND t.failed_sequence::text = p.folge AND t.error <> '${PLATZHALTER}'`,
    setze: `error = '${PLATZHALTER}'`,
  },
  {
    // Erledigte Meldungen an die Apps enthalten das ganze Ereignis.
    tabelle: 'queue.river_job',
    wo: `${AUFTRAG_ZUM_EREIGNIS} AND ${ERLEDIGT}`,
  },
];
const EREIGNISSE_CTE = `WITH p AS (
  SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS p(instanz, aggregat, id, folge))`;
const alsListen = (ereignisse) =>
  ['instanz', 'aggregat', 'id', 'folge'].map((name) => ereignisse.map((e) => e[name]));

/** Spalten, in denen ZITADEL ablegt, was hier eine Frist hat. */
const SPALTEN_MIT_FRIST = ['login_hint', 'user_agent_ip', 'user_agent_header'];

// --- Lesen ------------------------------------------------------------------------

/** Was das Werkzeug nicht einordnen kann. Dann wird nicht einmal gezählt. */
async function unbekanntes(client) {
  const gruende = [];
  const { rows: angaben } = await client.query(
    `SELECT DISTINCT e.event_type AS art,
            CASE WHEN jsonb_typeof(e.payload) <> 'object' THEN '(kein Objekt)' ELSE k.angabe END AS angabe
       FROM eventstore.events2 e
       LEFT JOIN LATERAL jsonb_object_keys(
              CASE WHEN jsonb_typeof(e.payload) = 'object' THEN e.payload ELSE '{}' END) k(angabe) ON true
      WHERE e.aggregate_type IN ('session', 'oidc_session', 'auth_request')
         OR e.event_type = ANY($1::text[])
         OR e.event_type LIKE 'user.human.password.%'
         OR e.payload ?| $2::text[]`,
    [HASH_ARTEN, ANGABEN_MIT_FRIST],
  );
  for (const { art, angabe } of angaben) {
    try {
      pruefeBestand(art, angabe);
    } catch (fehler) {
      if (!(fehler instanceof OhneRegel)) throw fehler;
      gruende.push(`ohne Regel: ${fehler.message}`);
    }
  }
  // Ein Update von ZITADEL legt Tabellen unter neuem Namen an und lässt die alten stehen.
  const { rows: tabellen } = await client.query(
    `SELECT 'Tabelle fehlt: ' || name AS grund
       FROM unnest($1::text[]) name WHERE to_regclass(name) IS NULL
     UNION ALL
     SELECT DISTINCT 'Tabelle ohne Regel: ' || n.nspname || '.' || c.relname
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       JOIN pg_attribute a ON a.attrelid = c.oid AND NOT a.attisdropped
      WHERE c.relkind = 'r' AND ${EIGENE_SCHEMAS} AND a.attname = ANY($2::text[])
        AND n.nspname || '.' || c.relname <> ALL($1::text[])`,
    [WEITERE.map((w) => w.tabelle), SPALTEN_MIT_FRIST],
  );
  return [...gruende, ...tabellen.map((zeile) => zeile.grund)];
}

const SPALTEN = `e.instance_id AS instanz, e.aggregate_type AS aggregat, e.aggregate_id AS id,
  e.sequence::text AS folge, e.event_type AS art, e.created_at AS am, e.payload AS inhalt`;
const gruppiert = (ereignisse) =>
  Map.groupBy(ereignisse, (e) => `${e.instanz}/${e.aggregat}/${e.id}`).values();

/** Alle Passwort-Hashes der Konten, die mehr als einen haben. */
async function hashverlaeufe(client) {
  const { rows } = await client.query(
    `SELECT ${SPALTEN}
       FROM eventstore.events2 e
       JOIN (SELECT instance_id, aggregate_id FROM eventstore.events2
              WHERE aggregate_type = 'user' AND event_type = ANY($1::text[]) AND payload->>'encodedHash' <> ''
              GROUP BY instance_id, aggregate_id HAVING count(*) > 1) m USING (instance_id, aggregate_id)
      WHERE e.aggregate_type = 'user' AND e.event_type = ANY($1::text[]) AND e.payload->>'encodedHash' <> ''
      ORDER BY e.position, e.in_tx_order`,
    [HASH_ARTEN],
  );
  return gruppiert(rows);
}

/** Alle Ereignisse der Sitzungen, Token und Anmeldeanfragen, die noch eine Angabe mit Frist tragen. */
async function ablaeufe(client) {
  const { rows } = await client.query(
    `SELECT ${SPALTEN}
       FROM eventstore.events2 e
       JOIN (SELECT instance_id, aggregate_type, aggregate_id FROM eventstore.events2
              WHERE (aggregate_type = 'session' AND event_type = 'session.added' AND payload ? 'user_agent')
                 OR (aggregate_type = 'oidc_session' AND event_type = 'oidc_session.added' AND payload ? 'userAgent')
                 OR (aggregate_type = 'auth_request' AND event_type = 'auth_request.added' AND payload ? 'login_hint')
            ) m USING (instance_id, aggregate_type, aggregate_id)
      ORDER BY e.position, e.in_tx_order`,
  );
  return gruppiert(rows);
}

const FRIST = { session: sitzungsfrist, oidc_session: tokenfrist, auth_request: anfragefrist };
/** Die Person hinter einer Sitzung, einem Token oder einer Anmeldeanfrage, sofern bekannt. */
const personVon = (ereignisse) =>
  ereignisse.map((e) => e.inhalt?.userID ?? e.inhalt?.user_id).find(Boolean);

/** Sucht zusammen, was zum Stichtag fällig ist. Schreibt nichts. */
async function plane(client, stichtag) {
  const unbekannt = await unbekanntes(client);
  if (unbekannt.length > 0) return { hindernisse: unbekannt, zaehlbar: false, offen: [] };

  // Gelöschte Personen rührt dieser Umfang nicht an: Für sie gilt ihre eigene
  // Bedenkzeit, danach nimmt der Umfang „geloescht“ alles auf einmal.
  const geloescht = new Set(
    (await geloeschteKonten(client))
      .filter((k) => k.mensch)
      .map((k) => `${k.instanz}/${k.kennung}`),
  );
  const hindernisse = [];
  const offen = [];
  const leer = () => Object.fromEntries(Object.keys(FRISTEN_TAGE).map((gruppe) => [gruppe, 0]));
  const zahlen = { faellig: leer(), wartend: leer(), ohneEnde: 0, vonGeloeschten: 0 };

  const merke = (ereignis, frist) => {
    if (frist.beginn === null) {
      zahlen.ohneEnde += 1;
    } else if (!faellig(frist, stichtag)) {
      zahlen.wartend[frist.gruppe] += 1;
    } else {
      const aenderung = kuerze(ereignis.art, ereignis.inhalt);
      if (!aenderung) return;
      zahlen.faellig[frist.gruppe] += 1;
      offen.push({ ...ereignis, ...aenderung });
    }
  };

  /** Ein Ablauf, der sich nicht deuten lässt, hält alles an. */
  const deute = (schritt) => {
    try {
      schritt();
    } catch (fehler) {
      if (!(fehler instanceof Unklar)) throw fehler;
      hindernisse.push(fehler.message);
    }
  };
  for (const ereignisse of await hashverlaeufe(client)) {
    const [{ instanz, id }] = ereignisse;
    if (geloescht.has(`${instanz}/${id}`)) continue;
    deute(() => {
      for (const { ereignis, beginn } of ersetzteHashes(ereignisse)) {
        merke(ereignis, { gruppe: 'passwortHashes', beginn });
      }
    });
  }
  for (const ereignisse of await ablaeufe(client)) {
    const [erstes] = ereignisse;
    if (geloescht.has(`${erstes.instanz}/${personVon(ereignisse)}`)) {
      zahlen.vonGeloeschten += 1;
      continue;
    }
    deute(() => {
      // Das erste Ereignis ist immer `….added` und trägt die Angabe.
      if (erstes.art !== `${erstes.aggregat}.added`) throw new Unklar('Anfang eines Ablaufs fehlt');
      const frist = FRIST[erstes.aggregat](ereignisse);
      if (frist) merke(erstes, frist);
    });
  }

  const weitere = {};
  for (const { tabelle, wo } of WEITERE) {
    const { rows } = await client.query(
      `${EREIGNISSE_CTE} SELECT count(*)::int AS anzahl FROM ${tabelle} t, p WHERE ${wo}`,
      alsListen(offen),
    );
    weitere[tabelle] = rows[0].anzahl;
  }
  const { rows: auftraege } = await client.query(
    `${EREIGNISSE_CTE} SELECT 1 FROM queue.river_job t, p WHERE ${AUFTRAG_ZUM_EREIGNIS} AND NOT (${ERLEDIGT})`,
    alsListen(offen),
  );
  hindernisse.push(...auftraege.map(() => 'offener Auftrag in queue.river_job'));
  return { hindernisse, zaehlbar: true, offen, zahlen, weitere };
}

/**
 * Fingerabdruck der gültigen Passwort-Hashes aller Konten. Bewusst in SQL und
 * nach `sequence`, unabhängig davon, wie ersetzteHashes rechnet.
 */
async function gueltigeHashes(client) {
  const { rows } = await client.query(
    `SELECT md5(string_agg(hash, '#' ORDER BY instance_id, aggregate_id)) AS abdruck
       FROM (SELECT DISTINCT ON (instance_id, aggregate_id) instance_id, aggregate_id, payload->>'encodedHash' AS hash
               FROM eventstore.events2
              WHERE aggregate_type = 'user' AND event_type = ANY($1::text[]) AND payload->>'encodedHash' <> ''
              ORDER BY instance_id, aggregate_id, sequence DESC) g`,
    [HASH_ARTEN],
  );
  return rows[0].abdruck;
}

// --- Schreiben und nachsehen --------------------------------------------------------

/** Ändert alles Fällige in einer Transaktion. Stimmt danach etwas nicht, bleibt alles beim Alten. */
async function aendere(client, stichtag, erwartet) {
  // Ein fester Stand: Was ZITADEL währenddessen schreibt, verschiebt die Prüfungen nicht.
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
  try {
    const plan = await plane(client, stichtag);
    if (plan.hindernisse.length > 0) throw new Abbruch(plan.hindernisse[0]);
    if (plan.offen.length !== erwartet) throw new Abbruch('seit der Zählung verändert');
    const vorher = await gueltigeHashes(client);

    for (const { instanz, aggregat, id, folge, weg, ersatz } of plan.offen) {
      const { rowCount } = await client.query(
        `UPDATE eventstore.events2 SET payload = (payload - $5::text[]) || $6::jsonb
          WHERE instance_id = $1 AND aggregate_type = $2 AND aggregate_id = $3 AND sequence = $4::bigint`,
        [instanz, aggregat, id, folge, weg, JSON.stringify(ersatz)],
      );
      if (rowCount !== 1) throw new Abbruch('Ereignis nicht eindeutig');
    }
    for (const { tabelle, wo, setze } of WEITERE) {
      if (plan.weitere[tabelle] === 0) continue;
      await client.query(
        setze
          ? `${EREIGNISSE_CTE} UPDATE ${tabelle} t SET ${setze} FROM p WHERE ${wo}`
          : `${EREIGNISSE_CTE} DELETE FROM ${tabelle} t USING p WHERE ${wo}`,
        alsListen(plan.offen),
      );
    }

    if ((await gueltigeHashes(client)) !== vorher) {
      throw new Abbruch('Ein gültiger Passwort-Hash wäre verändert, nichts geändert');
    }
    const danach = await plane(client, stichtag);
    if (danach.hindernisse.length > 0 || danach.offen.length > 0) {
      throw new Abbruch('Nach dem Ändern noch etwas offen, nichts geändert');
    }
    // Nur Hashes sind für die Suche eindeutig genug. Eine IP-Adresse oder
    // E-Mail-Adresse darf in einer jüngeren Anmeldung zu Recht noch stehen.
    const hashes = plan.offen.map((e) => e.inhalt.encodedHash).filter(Boolean);
    const uebrig = await reste(client, hashes);
    if (Object.keys(uebrig).length > 0) {
      throw new Abbruch(`Reste gefunden, nichts geändert: ${JSON.stringify(uebrig)}`);
    }
    await client.query('COMMIT');
    return hashes;
  } catch (fehler) {
    await client.query('ROLLBACK');
    throw fehler;
  }
}

// --- Ablauf ---------------------------------------------------------------------------

/**
 * Zählt oder ändert. `stichtag` stammt aus der Probe, damit der Ernstlauf genau
 * das ändert, was sie gezählt hat; ohne Angabe gilt jetzt.
 */
export async function laufeBestand(client, { modus, stichtag, erwartet }) {
  const { rows } = await client.query('SELECT now() AS jetzt');
  const jetzt = rows[0].jetzt;
  const bis = stichtag ?? jetzt;
  if (bis > jetzt) throw new Abbruch('--stichtag liegt in der Zukunft');

  const plan = await plane(client, bis);
  const hindernisse = {};
  for (const grund of plan.hindernisse) hindernisse[grund] = (hindernisse[grund] ?? 0) + 1;
  const bericht = {
    modus,
    umfang: 'bestand',
    zeitpunkt: jetzt.toISOString(),
    stichtag: bis.toISOString(),
    fristenTage: FRISTEN_TAGE,
    ...(plan.zaehlbar && {
      zuAendern: { gesamt: plan.offen.length, ereignisse: plan.zahlen.faellig, ...plan.weitere },
      fristLaeuft: plan.zahlen.wartend,
      sitzungenOhneAblauf: plan.zahlen.ohneEnde,
      vonGeloeschtenKonten: plan.zahlen.vonGeloeschten,
    }),
    hindernisse,
  };
  const ende = (ergebnis, gut, mehr = {}) => ({ bericht: { ...bericht, ergebnis, ...mehr }, gut });

  if (plan.hindernisse.length > 0) return ende('angehalten, nichts geändert', false);
  if (modus === 'probe') return ende('nur gezählt', true);
  if (plan.offen.length !== erwartet) {
    return ende(`erwartet ${erwartet}, offen ${plan.offen.length}: nichts geändert`, false);
  }
  await client.query('COMMIT'); // Ende der nur lesenden Transaktion
  let hashes;
  try {
    hashes = await aendere(client, bis, erwartet);
  } catch (fehler) {
    return ende('abgebrochen, nichts geändert', false, { grund: grundVon(fehler) });
  }
  try {
    // Auch bei 0 offenen: So lässt sich ein abgebrochenes Aufräumen nachholen.
    await raeumeAuf(
      client,
      hashes,
      WEITERE.map((w) => w.tabelle),
    );
  } catch (fehler) {
    return ende(`${erwartet} geändert, Aufräumen abgebrochen`, false, { grund: grundVon(fehler) });
  }
  return ende(`${erwartet} geändert, keine Reste`, true);
}

/** Meldungen der Datenbank können Werte nennen; deshalb nur der Fehlercode. */
const grundVon = (fehler) =>
  fehler instanceof Abbruch ? fehler.message : `Datenbankfehler ${fehler.code ?? ''}`;
