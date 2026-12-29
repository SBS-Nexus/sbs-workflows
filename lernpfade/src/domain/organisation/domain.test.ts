import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DOMAIN_BEITRITT_TEXT,
  domainAusAdresse,
  pruefeDomain,
  txtName,
  txtPasst,
  txtWert,
  urteileUeberDomainBeitritt,
  type DomainBeitrittsLage,
} from './domain.ts';

test('Domain: bereinigt, klein, Punycode; Unsinn und Subdomain-Fragmente abgelehnt', () => {
  const ok = (e: string) => {
    const r = pruefeDomain(e);
    assert.equal(r.ok, true, `${e}: ${JSON.stringify(r)}`);
    return (r as { domain: string }).domain;
  };
  assert.equal(ok(' Firma.DE '), 'firma.de');
  assert.equal(ok('@firma.de'), 'firma.de');
  assert.equal(ok('ada@firma.de'), 'firma.de');
  assert.equal(ok('https://firma.de/impressum'), 'firma.de');
  assert.equal(ok('firma.de.'), 'firma.de');
  assert.equal(ok('vertrieb.firma.co.uk'), 'vertrieb.firma.co.uk');
  assert.equal(ok('müller.de'), 'xn--mller-kva.de');
  assert.equal(ok('aipfad.test'), 'aipfad.test');
  for (const falsch of ['', '   ', 'firma', 'firma.', '-firma.de', 'firma-.de', 'fir_ma.de', 'firma.d', 'firma.123', 'a'.repeat(64) + '.de', 42, null]) {
    assert.equal(pruefeDomain(falsch).ok, false, String(falsch));
  }
});

test('Freemail und Plattform-Domains lassen sich nicht beanspruchen', () => {
  for (const d of ['gmail.com', 'GMX.de', 'web.de', 't-online.de', 'outlook.com', 'icloud.com', 'posteo.de', 'lernpfade.net', 'aipfad.de']) {
    const r = pruefeDomain(d);
    assert.equal(r.ok, false, d);
    assert.match((r as { grund: string }).grund, /lassen sich nicht beanspruchen/);
  }
});

test('Domain aus einer Adresse', () => {
  assert.equal(domainAusAdresse('Ada@Firma.DE'), 'firma.de');
  assert.equal(domainAusAdresse('a@b@firma.de'), 'firma.de');
  assert.equal(domainAusAdresse('keine-adresse'), null);
  assert.equal(domainAusAdresse('@firma.de'), null);
  assert.equal(domainAusAdresse('ada@'), null);
  assert.equal(domainAusAdresse(null), null);
});

test('TXT-Eintrag: Name, Wert, genaue Übereinstimmung', () => {
  assert.equal(txtName('firma.de'), '_lernpfade-verifizierung.firma.de');
  assert.equal(txtWert('abc'), 'lernpfade-verifizierung=abc');
  assert.equal(txtPasst(['v=spf1 -all', ' lernpfade-verifizierung=abc '], 'abc'), true);
  assert.equal(txtPasst(['lernpfade-verifizierung=abcd'], 'abc'), false);
  assert.equal(txtPasst(['lernpfade-verifizierung=ab'], 'abc'), false);
  assert.equal(txtPasst([], 'abc'), false);
});

const lage = (extra: Partial<DomainBeitrittsLage> = {}): DomainBeitrittsLage => ({
  offen: true,
  domain: 'firma.de',
  organisationGesperrt: false,
  schonMitglied: false,
  freiePlaetze: 3,
  ...extra,
});
const bestaetigt = { email: 'ada@firma.de', emailBestaetigt: true };

test('Beitritt per Domain: nur mit bestätigter Adresse genau dieser Domain und freiem Platz', () => {
  assert.deepEqual(urteileUeberDomainBeitritt(lage(), bestaetigt), { ok: true });
  assert.deepEqual(urteileUeberDomainBeitritt(lage(), { email: 'ADA@Firma.de', emailBestaetigt: true }), { ok: true });
  const grund = (l: DomainBeitrittsLage, p: { email: string | null; emailBestaetigt: boolean }) =>
    (urteileUeberDomainBeitritt(l, p) as { grund: string }).grund;
  assert.equal(grund(lage({ offen: false }), bestaetigt), 'geschlossen');
  assert.equal(grund(lage({ organisationGesperrt: true }), bestaetigt), 'gesperrt');
  assert.equal(grund(lage(), { email: 'ada@firma.de', emailBestaetigt: false }), 'adresse-unbestaetigt');
  assert.equal(grund(lage(), { email: null, emailBestaetigt: true }), 'adresse-unbestaetigt');
  assert.equal(grund(lage(), { email: 'ada@vertrieb.firma.de', emailBestaetigt: true }), 'adresse-falsch');
  assert.equal(grund(lage(), { email: 'ada@firma.de.evil.com', emailBestaetigt: true }), 'adresse-falsch');
  assert.equal(grund(lage({ schonMitglied: true }), bestaetigt), 'schon-mitglied');
  assert.equal(grund(lage({ freiePlaetze: 0 }), bestaetigt), 'voll');
  for (const text of Object.values(DOMAIN_BEITRITT_TEXT)) assert.ok(text.length > 10);
});
