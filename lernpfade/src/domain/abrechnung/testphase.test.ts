import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  istGesperrt,
  kalendertageBis,
  restTageText,
  testphaseAbgelaufen,
  testphaseEnde,
  vertragslage,
} from './testphase.ts';

const angelegt = new Date('2026-12-01T10:00:00Z');
const ende = testphaseEnde(angelegt);

test('Testphase: 30 Tage ab Anlage', () => {
  assert.equal(ende.toISOString(), '2026-12-31T10:00:00.000Z');
});

test('Kalendertage zählen in Berlin, auch über den Wechsel der Sommerzeit', () => {
  assert.equal(kalendertageBis(ende, new Date('2026-12-31T05:00:00Z')), 0, 'am selben Tag');
  assert.equal(kalendertageBis(ende, new Date('2026-12-30T22:59:00Z')), 1, '23:59 Uhr am Vortag in Berlin');
  assert.equal(kalendertageBis(ende, new Date('2026-12-30T23:00:00Z')), 0, '0:00 Uhr in Berlin ist schon der 31.');
  // Ende März wird die Uhr umgestellt; ein Tag bleibt ein Tag.
  assert.equal(kalendertageBis(new Date('2027-03-29T10:00:00Z'), new Date('2027-03-27T10:00:00Z')), 2);
});

test('Gesperrt erst ab dem Ende, ohne Hintergrundlauf', () => {
  assert.equal(istGesperrt('TRIAL', ende, new Date(ende.getTime() - 1)), false);
  assert.equal(istGesperrt('TRIAL', ende, ende), true);
  assert.equal(istGesperrt('TRIAL', null, new Date('2030-01-01')), false, 'ohne Enddatum keine Sperre');
  assert.equal(istGesperrt('ACTIVE', ende, new Date('2030-01-01')), false, 'Abo läuft');
  assert.equal(istGesperrt('SUSPENDED', null, angelegt), true);
  assert.equal(testphaseAbgelaufen('TRIAL', ende, ende), true);
  assert.equal(testphaseAbgelaufen('SUSPENDED', ende, ende), false, 'schon vermerkt');
});

test('Vertragslage: Testphase, bald endend, beendet, Abo, Abo beendet', () => {
  assert.deepEqual(vertragslage({ status: 'TRIAL', testphaseEndetAm: ende, hatteAbo: false }, angelegt), {
    art: 'testphase',
    endetAm: ende,
    restTage: 30,
    bald: false,
  });
  const siebenVorher = new Date('2026-12-24T09:00:00Z');
  assert.deepEqual(vertragslage({ status: 'TRIAL', testphaseEndetAm: ende, hatteAbo: false }, siebenVorher), {
    art: 'testphase',
    endetAm: ende,
    restTage: 7,
    bald: true,
  });
  assert.deepEqual(vertragslage({ status: 'TRIAL', testphaseEndetAm: ende, hatteAbo: false }, ende), {
    art: 'testphase-beendet',
    endeteAm: ende,
  });
  assert.deepEqual(vertragslage({ status: 'SUSPENDED', testphaseEndetAm: ende, hatteAbo: false }, ende), {
    art: 'testphase-beendet',
    endeteAm: ende,
  });
  assert.deepEqual(vertragslage({ status: 'SUSPENDED', testphaseEndetAm: ende, hatteAbo: true }, ende), {
    art: 'abo-beendet',
  });
  assert.deepEqual(vertragslage({ status: 'ACTIVE', testphaseEndetAm: ende, hatteAbo: true }, ende), { art: 'abo' });
});

test('Restzeit in Worten', () => {
  assert.equal(restTageText(0), 'heute');
  assert.equal(restTageText(1), 'morgen');
  assert.equal(restTageText(5), 'in 5 Tagen');
});
