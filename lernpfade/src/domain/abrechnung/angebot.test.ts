import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anfrageZeilen, pruefeAngebotsanfrage } from './angebot.ts';

const KONTAKT = 'info@example.test';
const gut = {
  plaetze: '60',
  firma: 'Konzern AG',
  strasse: 'Allee 1',
  plz: '10115',
  ort: 'Berlin',
  land: 'DE',
  ustId: '',
  bestellnummer: '  PO-2026 / 17 ',
  nachricht: 'Start  im Januar.\r\n\r\n\r\n\u0007Danke',
  alsUnternehmen: 'on',
};
const grund = (e: Record<string, unknown>, belegt = 0) =>
  (pruefeAngebotsanfrage({ ...gut, ...e }, belegt, KONTAKT) as { grund: string }).grund;

test('Anfrage: bereinigt, mit Rechnungsdaten, Bestellnummer und Nachricht', () => {
  assert.deepEqual(pruefeAngebotsanfrage(gut, 0, KONTAKT), {
    ok: true,
    anfrage: {
      plaetze: 60,
      rechnung: { firma: 'Konzern AG', strasse: 'Allee 1', plz: '10115', ort: 'Berlin', land: 'DE', ustId: null, steuerfall: 'inland' },
      bestellnummer: 'PO-2026 / 17',
      nachricht: 'Start im Januar.\n\nDanke',
    },
  });
  const ohne = pruefeAngebotsanfrage({ ...gut, bestellnummer: ' ', nachricht: undefined }, 0, KONTAKT);
  assert.equal(ohne.ok && ohne.anfrage.bestellnummer, null);
  assert.equal(ohne.ok && ohne.anfrage.nachricht, null);
});

test('Anfrage: ab 50 Plätzen, nicht weniger als heute Lernende, Grenzen', () => {
  assert.match(grund({ plaetze: '49' }), /ab 50 Plätzen\. Für weniger bucht ihr das Team-Abo/);
  assert.match(grund({ plaetze: '60' }, 70), /mindestens 70 Plätze an; 70 Lernende/);
  assert.match(grund({ plaetze: '10001' }), /ab 50 Plätzen/);
  assert.match(grund({ plaetze: '55.5' }), /ab 50 Plätzen/);
  assert.match(grund({ bestellnummer: 'x'.repeat(41) }), /höchstens 40 Zeichen/);
  assert.match(grund({ nachricht: 'x'.repeat(1001) }), /höchstens 1000 Zeichen/);
  assert.match(grund({ alsUnternehmen: undefined }), /nur für Unternehmen/);
  assert.match(grund({ land: 'AT', ustId: '' }), /brauchen wir eure USt-IdNr\./);
  assert.match(grund({ land: 'US' }), /Sitz in der EU/);
});

test('Mail an SBS: Betreff mit Testmodus, alle Angaben als Zeilen', () => {
  const a = pruefeAngebotsanfrage({ ...gut, land: 'AT', plz: '1010', ort: 'Wien', ustId: 'ATU12345678' }, 0, KONTAKT);
  assert.ok(a.ok);
  const { betreff, zeilen } = anfrageZeilen({
    organisation: 'Konzern',
    kuerzel: 'konzern',
    adresse: 'https://www.lernpfade.net/organisation/konzern',
    anfrage: a.anfrage,
    person: { name: 'Ada Admin', email: 'ada@konzern.example' },
    testmodus: true,
  });
  assert.equal(betreff, '[Testmodus] Angebotsanfrage: Konzern, 60 Plätze');
  const wert = Object.fromEntries(zeilen);
  assert.equal(wert['Anschrift'], 'Allee 1, 1010 Wien, AT');
  assert.equal(wert['USt-IdNr.'], 'ATU12345678');
  assert.equal(wert['Umsatzsteuer'], 'Reverse Charge (laut VIES gültig)');
  assert.equal(wert['Bestellnummer'], 'PO-2026 / 17');
  assert.equal(wert['Angefragt von'], 'Ada Admin <ada@konzern.example>');
});
