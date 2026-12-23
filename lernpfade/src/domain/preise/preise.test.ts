import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TESTPHASE_PLAETZE } from '../organisation/regeln.ts';
import {
  BILDUNG_RABATT_PROZENT,
  ersparnisProzent,
  euro,
  jahresbetragCent,
  mitBildungsrabatt,
  TEAM,
  TESTPHASE_TAGE,
  UNTERNEHMEN,
} from './preise.ts';

test('Preise wie am 30.11.2026 entschieden (docs/E7-PLAN.md)', () => {
  assert.equal(TEAM.jaehrlichJeMonatCent, 1200);
  assert.equal(TEAM.monatlichCent, 1500);
  assert.equal(UNTERNEHMEN.abLernende, TEAM.maxLernende + 1, 'Unternehmen beginnt, wo Team endet');
  assert.equal(UNTERNEHMEN.abJeMonatCent, 900);
  assert.equal(BILDUNG_RABATT_PROZENT, 50);
  assert.equal(TESTPHASE_TAGE, 30);
  assert.equal(TESTPHASE_PLAETZE, 10, 'Testphase mit den Plätzen der Organisationen');
});

test('Beträge auf Deutsch, ganze Euro ohne Nachkommastellen', () => {
  assert.equal(euro(1200), '12 €');
  assert.equal(euro(990), '9,90 €');
  assert.equal(euro(14400), '144 €');
  assert.equal(euro(0), '0 €');
  assert.throws(() => euro(-1), RangeError);
  assert.throws(() => euro(12.5), RangeError);
});

test('Jahresbetrag, Ersparnis und Bildungsrabatt', () => {
  assert.equal(jahresbetragCent(TEAM.jaehrlichJeMonatCent), 14400);
  assert.equal(ersparnisProzent(TEAM.jaehrlichJeMonatCent, TEAM.monatlichCent), 20);
  assert.equal(mitBildungsrabatt(TEAM.jaehrlichJeMonatCent), 600);
});
