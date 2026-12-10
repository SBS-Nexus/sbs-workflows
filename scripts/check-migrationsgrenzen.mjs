#!/usr/bin/env node
/**
 * E10 — Rücknahmegrenzen der Datenbank-Migrationen.
 *
 * Prisma kennt keine Rückwärts-Migrationen. Zurückgenommen wird bei uns, indem
 * der vorige Commit erneut ausgerollt wird; das Schema bleibt dabei, wie es
 * ist. Ob der vorige Code auf dem neueren Schema noch läuft, hängt davon ab,
 * was eine Migration tut. Das steht je Migration in
 * `docs/betrieb/MIGRATIONEN.md` – und dieser Check sorgt dafür, dass es dort
 * vollständig und ehrlich steht.
 *
 * Prüft, nur lesend:
 *  1. Jede Migration der vier Datenbanken hat genau eine Zeile, und jede Zeile
 *     gehört zu einer Migration, die es gibt.
 *  2. Die Klassen einer Zeile sind genau die, die das SQL der Migration
 *     verlangt (Regeln unten). Wer eine Spalte löscht, kann sie nicht als
 *     `ADDITIV` eintragen; wer nichts Riskantes tut, kann kein Risiko
 *     behaupten.
 *  3. Bei `ENUM`, `LOCKERUNG`, `DATEN` und `ZERSTÖREND` steht in der Spalte
 *     „Code zurück" nicht einfach „ja": Diese Klassen brechen den vorigen Code
 *     zumindest für einen Teil der Zeilen, oder der Rückweg kostet Daten.
 *
 * Es wird nichts repariert. Aufruf: `node scripts/check-migrationsgrenzen.mjs`.
 * Exit-Code 0 = alles eingeordnet, 1 = Befunde (mit Liste).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOKUMENT = 'docs/betrieb/MIGRATIONEN.md';

/** Ordner mit `prisma/migrations` – je einer pro Datenbank. */
export const DATENBANKEN = ['lernpfade', 'aipfad', 'pythonpfad', 'sqlpfad'];

export const KLASSEN = [
  'FUNDAMENT',
  'ADDITIV',
  'VERSCHÄRFUNG',
  'LOCKERUNG',
  'ENUM',
  'DATEN',
  'ZERSTÖREND',
];

/** Klassen, bei denen „Code zurück" nicht schlicht „ja" heißen darf. */
const NICHT_SCHLICHT_JA = new Set(['ENUM', 'LOCKERUNG', 'DATEN', 'ZERSTÖREND']);

/** Entfernt Kommentare und zerlegt das SQL in einzelne Anweisungen. */
export function anweisungen(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .split(';')
    .map((teil) => teil.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const tabelle = (text) => text.match(/^"?([A-Za-z0-9_]+)"?/)?.[1];

/**
 * Leitet die Klassen einer Migration aus ihrem SQL ab.
 * `erste` = erste Migration dieser Datenbank (Erstanlage).
 */
export function klassenAusSql(sql, erste = false) {
  if (erste) return new Set(['FUNDAMENT']);
  const liste = anweisungen(sql);
  const neu = new Set();
  for (const a of liste) {
    const m = a.match(/^CREATE TABLE (?:IF NOT EXISTS )?(.+)$/i);
    if (m) neu.add(tabelle(m[1]));
  }
  const klassen = new Set();
  for (const a of liste) {
    const gross = a.toUpperCase();
    const ziel = tabelle(a.match(/^ALTER TABLE (?:ONLY )?(?:IF EXISTS )?(.+)$/i)?.[1] ?? '');
    const bestehend = ziel !== undefined && !neu.has(ziel);

    if (/^ALTER TYPE .+ ADD VALUE/.test(gross)) klassen.add('ENUM');
    else if (/^(UPDATE|INSERT INTO)\b/.test(gross)) klassen.add('DATEN');
    else if (/^(DELETE FROM|TRUNCATE)\b/.test(gross)) klassen.add('ZERSTÖREND');
    else if (/^DROP (TABLE|TYPE|SCHEMA|VIEW)\b/.test(gross)) klassen.add('ZERSTÖREND');
    else if (/^DROP INDEX\b/.test(gross)) klassen.add('LOCKERUNG');
    else if (gross.startsWith('ALTER TABLE')) {
      if (/\bDROP COLUMN\b/.test(gross) || /\bRENAME\b/.test(gross)) klassen.add('ZERSTÖREND');
      else if (/\bALTER COLUMN .+ (SET DATA )?TYPE\b/.test(gross)) klassen.add('ZERSTÖREND');
      else if (/\bALTER COLUMN .+ DROP NOT NULL\b/.test(gross)) klassen.add('LOCKERUNG');
      else if (/\bDROP CONSTRAINT\b/.test(gross)) klassen.add('LOCKERUNG');
      else if (/\bALTER COLUMN .+ SET NOT NULL\b/.test(gross)) klassen.add('VERSCHÄRFUNG');
      else if (/\bADD CONSTRAINT\b/.test(gross) && bestehend) klassen.add('VERSCHÄRFUNG');
      else if (
        /\bADD COLUMN\b.+\bNOT NULL\b/.test(gross) &&
        !/\bDEFAULT\b/.test(gross) &&
        bestehend
      )
        klassen.add('VERSCHÄRFUNG');
      else klassen.add('ADDITIV');
    } else if (/^CREATE UNIQUE INDEX\b/.test(gross)) {
      const auf = tabelle(a.match(/ ON (?:ONLY )?(.+)$/i)?.[1] ?? '');
      klassen.add(auf !== undefined && !neu.has(auf) ? 'VERSCHÄRFUNG' : 'ADDITIV');
    } else klassen.add('ADDITIV');
  }
  return klassen;
}

/** Alle Migrationen als `datenbank/ordner`, je Datenbank in Reihenfolge. */
export function migrationen(basis = root) {
  const ergebnis = [];
  for (const db of DATENBANKEN) {
    const ordner = path.join(basis, db, 'prisma', 'migrations');
    if (!existsSync(ordner)) continue;
    const namen = readdirSync(ordner, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    namen.forEach((name, i) => {
      const datei = path.join(ordner, name, 'migration.sql');
      ergebnis.push({
        id: `${db}/${name}`,
        sql: existsSync(datei) ? readFileSync(datei, 'utf8') : null,
        erste: i === 0,
      });
    });
  }
  return ergebnis;
}

/** Liest die Tabellenzeilen des Dokuments: `| \`db/ordner\` | Klassen | Code zurück | … |`. */
export function zeilen(text) {
  const ergebnis = [];
  for (const zeile of text.split('\n')) {
    const zellen = zeile.split('|').map((z) => z.trim());
    if (zellen.length < 5) continue;
    const id = zellen[1].match(/^`([a-z]+\/[0-9]{14}_[a-z0-9_]+)`$/)?.[1];
    if (!id) continue;
    ergebnis.push({
      id,
      klassen: [...zellen[2].matchAll(/`([A-ZÄÖÜ]+)`/g)].map((t) => t[1]),
      codeZurueck: zellen[3],
      folgen: zellen[4],
    });
  }
  return ergebnis;
}

export function pruefe(basis = root) {
  const befunde = [];
  const dokument = path.join(basis, DOKUMENT);
  if (!existsSync(dokument)) return [`${DOKUMENT} fehlt.`];
  const eintraege = zeilen(readFileSync(dokument, 'utf8'));
  const vorhanden = migrationen(basis);

  const nachId = new Map();
  for (const e of eintraege) {
    if (nachId.has(e.id)) befunde.push(`${e.id}: steht mehr als einmal in ${DOKUMENT}.`);
    nachId.set(e.id, e);
  }
  const bekannt = new Set(vorhanden.map((m) => m.id));
  for (const e of eintraege) {
    if (!bekannt.has(e.id))
      befunde.push(`${e.id}: Zeile ohne Migration (umbenannt oder entfernt?).`);
  }

  for (const m of vorhanden) {
    if (m.sql === null) {
      befunde.push(`${m.id}: migration.sql fehlt.`);
      continue;
    }
    const e = nachId.get(m.id);
    if (!e) {
      befunde.push(`${m.id}: nicht eingeordnet – Zeile in ${DOKUMENT} ergänzen.`);
      continue;
    }
    const unbekannt = e.klassen.filter((k) => !KLASSEN.includes(k));
    if (unbekannt.length) befunde.push(`${m.id}: unbekannte Klasse ${unbekannt.join(', ')}.`);
    const soll = [...klassenAusSql(m.sql, m.erste)].sort();
    const ist = [...new Set(e.klassen)].sort();
    if (soll.join(',') !== ist.join(',')) {
      befunde.push(
        `${m.id}: Klassen laut SQL ${soll.join(', ')}, eingetragen ${ist.join(', ') || '(keine)'}.`,
      );
    }
    if (!/^(ja|nein|bedingt)\b/.test(e.codeZurueck)) {
      befunde.push(`${m.id}: „Code zurück" beginnt nicht mit ja, nein oder bedingt.`);
    } else if (e.codeZurueck.startsWith('ja') && soll.some((k) => NICHT_SCHLICHT_JA.has(k))) {
      befunde.push(`${m.id}: ${soll.join(', ')} erlaubt kein schlichtes „ja" bei „Code zurück".`);
    }
    if (e.folgen.length < 10) befunde.push(`${m.id}: Folgen der Rücknahme nicht beschrieben.`);
  }
  return befunde;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--klassen')) {
    for (const m of migrationen()) {
      console.log(`${m.id}\t${[...klassenAusSql(m.sql ?? '', m.erste)].join(', ')}`);
    }
    process.exit(0);
  }
  const befunde = pruefe();
  if (befunde.length) {
    console.error(`Rücknahmegrenzen: ${befunde.length} Befund(e)`);
    for (const b of befunde) console.error(`  - ${b}`);
    process.exit(1);
  }
  console.log(`Rücknahmegrenzen: ${migrationen().length} Migrationen eingeordnet.`);
}
