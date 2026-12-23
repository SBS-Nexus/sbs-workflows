import assert from 'node:assert/strict';
import test from 'node:test';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import { sitzungGesperrt, SperrvermerkZeitlimit } from './sperrliste.ts';

/**
 * Sperrvermerk ohne Datenbank (E05B): Antwortet sie nicht rechtzeitig oder
 * gar nicht, wirft die Prüfung, statt die Seite hängen zu lassen. Gegen echtes
 * Postgres prüft `sperrliste.integration.test.ts`.
 */
const mit = (findUnique: () => Promise<unknown>) =>
  ({ sessionRevocation: { findUnique } }) as unknown as PrismaClient;

test('hängt die Datenbank, bricht die Prüfung nach dem Zeitlimit ab', async () => {
  const beginn = Date.now();
  await assert.rejects(
    sitzungGesperrt(mit(() => new Promise(() => {})), 'sub-1', Date.now(), 50),
    SperrvermerkZeitlimit,
  );
  assert.ok(Date.now() - beginn < 1_000);
});

test('ein Fehler der Datenbank kommt durch', async () => {
  await assert.rejects(
    sitzungGesperrt(mit(() => Promise.reject(new Error('weg'))), 'sub-1', Date.now()),
    /weg/,
  );
});

test('vor dem Vermerk gesperrt, ab dem Vermerk nicht, ohne Vermerk nie', async () => {
  const vermerk = new Date('2026-12-08T12:00:00Z');
  const db = mit(async () => ({ notBefore: vermerk }));
  assert.equal(await sitzungGesperrt(db, 'sub-1', vermerk.getTime() - 1), true);
  assert.equal(await sitzungGesperrt(db, 'sub-1', vermerk.getTime()), false);
  assert.equal(await sitzungGesperrt(mit(async () => null), 'sub-1', 0), false);
});
