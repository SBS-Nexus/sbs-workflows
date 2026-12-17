import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EU_LAENDER,
  LAENDER_AUSWAHL,
  pruefeRechnungsdaten,
  REVERSE_CHARGE_HINWEIS,
  steuerfallFuer,
  ustIdBereinigt,
  ustIdPasst,
  type EuLand,
} from './steuer.ts';

const KONTAKT = 'info@example.test';
const DE = { firma: ' Muster   GmbH ', strasse: 'Hauptstraße 1', plz: '69469', ort: 'Weinheim', land: 'de', ustId: '' };
const AT = { firma: 'Beispiel GmbH', strasse: 'Ring 5', plz: '1010', ort: 'Wien', land: 'AT', ustId: 'atu 1234 5678' };
const grund = (e: Record<string, unknown>) => (pruefeRechnungsdaten(e as typeof DE, KONTAKT) as { grund: string }).grund;

test('Deutschland: 19 %, USt-IdNr. freiwillig, bereinigt', () => {
  assert.deepEqual(pruefeRechnungsdaten(DE, KONTAKT), {
    ok: true,
    daten: { firma: 'Muster GmbH', strasse: 'Hauptstraße 1', plz: '69469', ort: 'Weinheim', land: 'DE', ustId: null, steuerfall: 'inland' },
  });
  const mit = pruefeRechnungsdaten({ ...DE, ustId: 'de 123.456-789' }, KONTAKT);
  assert.equal(mit.ok && mit.daten.ustId, 'DE123456789');
  assert.match(grund({ ...DE, ustId: 'DE12345678' }), /passt nicht zu Deutschland/);
  assert.match(grund({ ...DE, ustId: 'ATU12345678' }), /beginnt mit DE/);
  assert.match(grund({ ...DE, plz: '6946' }), /fünf Ziffern/);
});

test('anderes EU-Land: nur mit passender USt-IdNr., dann Reverse Charge', () => {
  assert.deepEqual(pruefeRechnungsdaten(AT, KONTAKT), {
    ok: true,
    daten: { firma: 'Beispiel GmbH', strasse: 'Ring 5', plz: '1010', ort: 'Wien', land: 'AT', ustId: 'ATU12345678', steuerfall: 'reverse_charge' },
  });
  assert.match(grund({ ...AT, ustId: '' }), /Für Unternehmen in Österreich brauchen wir eure USt-IdNr\./);
  assert.match(grund({ ...AT, ustId: 'AT12345678' }), /passt nicht zu Österreich\. Sie beginnt mit AT/);
  assert.match(grund({ ...AT, ustId: 'DE123456789' }), /passt nicht zu Österreich/);
  // Griechenland: Land GR, Vorsatz EL.
  const gr = pruefeRechnungsdaten({ ...AT, land: 'GR', plz: '105 57', ustId: 'EL123456789' }, KONTAKT);
  assert.equal(gr.ok && gr.daten.ustId, 'EL123456789');
  assert.match(grund({ ...AT, land: 'GR', ustId: 'GR123456789' }), /beginnt mit EL/);
});

test('außerhalb der EU und unvollständige Angaben: verständlicher Grund', () => {
  for (const land of ['CH', 'GB', 'XI', 'US', '', 'hasOwnProperty']) {
    assert.match(grund({ ...DE, land }), new RegExp(`Sitz in der EU.*${KONTAKT.replace('.', '\\.')}`), land);
  }
  assert.match(grund({ ...DE, firma: 'X' }), /Namen eures Unternehmens/);
  assert.match(grund({ ...DE, strasse: '' }), /Straße und Hausnummer/);
  assert.match(grund({ ...DE, ort: ' ' }), /Ort/);
  assert.match(grund({ ...AT, plz: '' }), /Postleitzahl/);
  assert.match(grund({ ...DE, firma: 42 }), /Namen eures Unternehmens/);
});

test('Formate je Land: ein Beispiel passt, eine Ziffer zu viel nicht', () => {
  // Bei Ländern mit mehreren Längen die längste Form, sonst passt die Ziffer mehr.
  const beispiele: Record<EuLand, string> = {
    AT: 'ATU12345678', BE: 'BE0123456789', BG: 'BG1234567890', CY: 'CY12345678X', CZ: 'CZ1234567890',
    DE: 'DE123456789', DK: 'DK12345678', EE: 'EE123456789', ES: 'ESX1234567X', FI: 'FI12345678',
    FR: 'FRXX123456789', GR: 'EL123456789', HR: 'HR12345678901', HU: 'HU12345678', IE: 'IE1234567WA',
    IT: 'IT12345678901', LT: 'LT123456789012', LU: 'LU12345678', LV: 'LV12345678901', MT: 'MT12345678',
    NL: 'NL123456789B01', PL: 'PL1234567890', PT: 'PT123456789', RO: 'RO1234567890', SE: 'SE123456789001',
    SI: 'SI12345678', SK: 'SK1234567890',
  };
  assert.equal(Object.keys(EU_LAENDER).length, 27);
  for (const [land, nummer] of Object.entries(beispiele) as Array<[EuLand, string]>) {
    assert.equal(ustIdPasst(nummer, land), true, nummer);
    assert.equal(ustIdPasst(`${nummer}9`, land), false, `${nummer}9`);
  }
  assert.equal(ustIdBereinigt(' nl 1234.567-89 b01 '), 'NL123456789B01');
  assert.equal(ustIdBereinigt(undefined), '');
});

test('Auswahl: Deutschland zuerst, alle 27 Länder, Steuerfall und Hinweis', () => {
  assert.equal(LAENDER_AUSWAHL[0]?.code, 'DE');
  assert.equal(LAENDER_AUSWAHL.length, 27);
  assert.equal(LAENDER_AUSWAHL[1]?.name, 'Belgien');
  assert.equal(steuerfallFuer('DE'), 'inland');
  assert.equal(steuerfallFuer('FR'), 'reverse_charge');
  assert.match(REVERSE_CHARGE_HINWEIS, /^Steuerschuldnerschaft des Leistungsempfängers/);
  assert.ok(REVERSE_CHARGE_HINWEIS.length <= 5000, 'Stripe nimmt höchstens 5000 Zeichen');
});
