// E10 — Gegenproben für scripts/check-migrationsgrenzen.mjs.
// Aufruf: node --test scripts/check-migrationsgrenzen.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { klassenAusSql, pruefe } from './check-migrationsgrenzen.mjs';

const klassen = (sql) => [...klassenAusSql(sql)].sort().join(',');

test('erkennt jede Klasse am SQL', () => {
  assert.equal(klassen('CREATE TABLE "a" ("id" TEXT); CREATE INDEX "i" ON "a"("id");'), 'ADDITIV');
  assert.equal(klassen('ALTER TABLE "users" ADD COLUMN "x" TEXT;'), 'ADDITIV');
  assert.equal(
    klassen('ALTER TABLE "users" ADD COLUMN "x" INTEGER NOT NULL DEFAULT 0;'),
    'ADDITIV',
  );
  assert.equal(klassen('ALTER TYPE "LabKind" ADD VALUE IF NOT EXISTS \'X\';'), 'ENUM');
  assert.equal(klassen('UPDATE "organizations" SET "a" = 1;'), 'DATEN');
  assert.equal(klassen('INSERT INTO "a" VALUES (1);'), 'DATEN');
  assert.equal(klassen('DELETE FROM "a";'), 'ZERSTÖREND');
  assert.equal(klassen('ALTER TABLE "users" DROP COLUMN "csrfSecret";'), 'ZERSTÖREND');
  assert.equal(klassen('ALTER TABLE "users" RENAME COLUMN "a" TO "b";'), 'ZERSTÖREND');
  assert.equal(
    klassen('ALTER TABLE "users" ALTER COLUMN "a" SET DATA TYPE INTEGER;'),
    'ZERSTÖREND',
  );
  assert.equal(klassen('DROP TABLE "a";'), 'ZERSTÖREND');
  assert.equal(klassen('ALTER TABLE "users" ALTER COLUMN "a" DROP NOT NULL;'), 'LOCKERUNG');
  assert.equal(klassen('ALTER TABLE "users" DROP CONSTRAINT "c";'), 'LOCKERUNG');
  assert.equal(klassen('DROP INDEX "i";'), 'LOCKERUNG');
  assert.equal(klassen('ALTER TABLE "users" ALTER COLUMN "a" SET NOT NULL;'), 'VERSCHÄRFUNG');
  assert.equal(klassen('ALTER TABLE "users" ADD COLUMN "a" TEXT NOT NULL;'), 'VERSCHÄRFUNG');
});

test('Regeln auf neuen Tabellen sind additiv, auf bestehenden eine Verschärfung', () => {
  const neu =
    'CREATE TABLE "t" ("a" TEXT); ALTER TABLE "t" ADD CONSTRAINT "c" CHECK ("a" <> \'\');';
  assert.equal(klassen(neu), 'ADDITIV');
  assert.equal(klassen('ALTER TABLE "u" ADD CONSTRAINT "c" CHECK ("a" <> \'\');'), 'VERSCHÄRFUNG');
  assert.equal(
    klassen('CREATE TABLE "t" ("a" TEXT); CREATE UNIQUE INDEX "k" ON "t"("a");'),
    'ADDITIV',
  );
  assert.equal(klassen('CREATE UNIQUE INDEX "k" ON "users"("a");'), 'VERSCHÄRFUNG');
});

test('Kommentare zählen nicht als Anweisung', () => {
  const sql = '-- DROP TABLE "a";\n/* UPDATE "b" SET x = 1; */\nCREATE INDEX "i" ON "a"("x");';
  assert.equal(klassen(sql), 'ADDITIV');
  assert.equal([...klassenAusSql('DROP TABLE "a";', true)].join(','), 'FUNDAMENT');
});

/** Baut eine Wegwerf-Ablage mit einer Datenbank `lernpfade` und dem Dokument. */
function ablage(migrationenSql, tabelle) {
  const basis = mkdtempSync(path.join(tmpdir(), 'migrationsgrenzen-'));
  for (const [name, sql] of Object.entries(migrationenSql)) {
    const ordner = path.join(basis, 'lernpfade', 'prisma', 'migrations', name);
    mkdirSync(ordner, { recursive: true });
    writeFileSync(path.join(ordner, 'migration.sql'), sql);
  }
  mkdirSync(path.join(basis, 'docs', 'betrieb'), { recursive: true });
  writeFileSync(path.join(basis, 'docs', 'betrieb', 'MIGRATIONEN.md'), tabelle);
  return basis;
}

const ERSTE = { '20260101000000_start': 'CREATE TABLE "a" ("id" TEXT);' };
const ZEILE_ERSTE =
  '| `lernpfade/20260101000000_start` | `FUNDAMENT` | nein | Davor gibt es keine App. |';

function befunde(migrationenSql, zeilen) {
  const basis = ablage(
    migrationenSql,
    ['| M | K | C | F |', '| - | - | - | - |', ...zeilen].join('\n'),
  );
  try {
    return pruefe(basis);
  } finally {
    rmSync(basis, { recursive: true, force: true });
  }
}

test('vollständige und richtige Tabelle ist ohne Befund', () => {
  const sql = { ...ERSTE, '20260102000000_spalte': 'ALTER TABLE "a" ADD COLUMN "b" TEXT;' };
  const zeilen = [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_spalte` | `ADDITIV` | ja | Die Spalte bleibt und wird nicht gelesen. |',
  ];
  assert.deepEqual(befunde(sql, zeilen), []);
});

test('fehlende Zeile, Zeile ohne Migration und doppelte Zeile fallen auf', () => {
  const sql = { ...ERSTE, '20260102000000_spalte': 'ALTER TABLE "a" ADD COLUMN "b" TEXT;' };
  const ergebnis = befunde(sql, [
    ZEILE_ERSTE,
    ZEILE_ERSTE,
    '| `lernpfade/20260103000000_gibtsnicht` | `ADDITIV` | ja | Diese Migration gibt es nicht. |',
  ]);
  assert.equal(ergebnis.length, 3);
  assert.match(ergebnis.join('\n'), /mehr als einmal/);
  assert.match(ergebnis.join('\n'), /20260103000000_gibtsnicht: Zeile ohne Migration/);
  assert.match(ergebnis.join('\n'), /20260102000000_spalte: nicht eingeordnet/);
});

test('falsche Klasse fällt in beide Richtungen auf', () => {
  const sql = { ...ERSTE, '20260102000000_weg': 'ALTER TABLE "a" DROP COLUMN "b";' };
  const zuWenig = befunde(sql, [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_weg` | `ADDITIV` | nein | Die Spalte ist danach weg. |',
  ]);
  assert.match(zuWenig.join('\n'), /Klassen laut SQL ZERSTÖREND, eingetragen ADDITIV/);

  const sql2 = { ...ERSTE, '20260102000000_spalte': 'ALTER TABLE "a" ADD COLUMN "b" TEXT;' };
  const zuViel = befunde(sql2, [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_spalte` | `ADDITIV`, `DATEN` | bedingt | Die Spalte bleibt bestehen. |',
  ]);
  assert.match(zuViel.join('\n'), /Klassen laut SQL ADDITIV, eingetragen ADDITIV, DATEN/);
});

test('riskante Klassen erlauben kein schlichtes ja, und Folgen müssen dastehen', () => {
  const sql = { ...ERSTE, '20260102000000_wert': 'ALTER TYPE "K" ADD VALUE \'X\';' };
  const ja = befunde(sql, [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_wert` | `ENUM` | ja | Der Wert bleibt im Typ stehen. |',
  ]);
  assert.match(ja.join('\n'), /kein schlichtes „ja"/);

  const kurz = befunde(sql, [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_wert` | `ENUM` | nein | — |',
  ]);
  assert.match(kurz.join('\n'), /Folgen der Rücknahme nicht beschrieben/);

  const frei = befunde(sql, [
    ZEILE_ERSTE,
    '| `lernpfade/20260102000000_wert` | `ENUM` | vielleicht | Der Wert bleibt im Typ stehen. |',
  ]);
  assert.match(frei.join('\n'), /beginnt nicht mit ja, nein oder bedingt/);
});
