import assert from 'node:assert/strict';
import { test } from 'node:test';
import { erinnerungsMail, faelligeErinnerung, type Erinnerung } from './erinnerung.ts';

const ende = new Date('2026-12-31T10:00:00Z');
const tag = (iso: string) => new Date(iso);
const nichts = new Set<Erinnerung>();

test('7 Tage vorher: erste Erinnerung, auch wenn ein Lauf ausfiel', () => {
  assert.equal(faelligeErinnerung(ende, tag('2026-12-23T09:00:00Z'), nichts), null, '8 Tage vorher noch nichts');
  assert.equal(faelligeErinnerung(ende, tag('2026-12-24T09:00:00Z'), nichts), '7');
  assert.equal(faelligeErinnerung(ende, tag('2026-12-27T09:00:00Z'), nichts), '7', 'verspätet nachgeholt');
  assert.equal(faelligeErinnerung(ende, tag('2026-12-24T09:00:00Z'), new Set(['7'])), null, 'nie doppelt');
});

test('1 Tag vorher: letzte Erinnerung, nie beide auf einmal', () => {
  assert.equal(faelligeErinnerung(ende, tag('2026-12-30T09:00:00Z'), new Set(['7'])), '1');
  assert.equal(faelligeErinnerung(ende, tag('2026-12-30T09:00:00Z'), nichts), '1', 'nur die letzte');
  assert.equal(faelligeErinnerung(ende, tag('2026-12-31T08:00:00Z'), new Set(['1'])), null);
  assert.equal(faelligeErinnerung(ende, tag('2026-12-29T09:00:00Z'), new Set(['1'])), null);
  assert.equal(faelligeErinnerung(ende, ende, nichts), null, 'nach dem Ende keine Erinnerung');
});

test('Mail: freigegebener Text mit Datum, Preisen und Link; HTML maskiert', () => {
  const mail = erinnerungsMail({
    art: '7',
    name: 'Ada <Admin>',
    organisation: 'Muster & Söhne',
    endetAm: ende,
    adresse: 'https://www.lernpfade.net/organisation/muster#org-abo',
  });
  assert.equal(mail.betreff, 'Eure Testphase bei Lernpfade endet am 31. Dezember 2026');
  assert.match(mail.text, /^Hallo Ada <Admin>,\n\ndie kostenlose Testphase von „Muster & Söhne“ endet am 31\. Dezember 2026\./);
  assert.match(mail.text, /Team-Abo: 12 € je Lernende und Monat bei Jahreszahlung, 15 € bei monatlicher Zahlung, netto\./);
  assert.match(mail.text, /Abo abschließen: https:\/\/www\.lernpfade\.net\/organisation\/muster#org-abo/);
  assert.match(mail.text, /Fragen\? Antworte einfach auf diese E-Mail\.\nLernpfade · SBS Deutschland GmbH & Co\. KG$/);
  assert.ok(mail.html.includes('Hallo Ada &lt;Admin&gt;,'));
  assert.ok(mail.html.includes('„Muster &amp; Söhne“'));
  assert.ok(!mail.html.includes('<Admin>'));
  assert.equal(erinnerungsMail({ art: '1', name: 'A', organisation: 'B', endetAm: ende, adresse: 'x' }).betreff, 'Eure Testphase bei Lernpfade endet morgen');
});
