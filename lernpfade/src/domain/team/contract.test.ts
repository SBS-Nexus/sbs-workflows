import assert from 'node:assert/strict';
import test from 'node:test';
import { pruefeTeamQuelle, TeamQuellenFehler } from './contract.ts';

const GUELTIG = {
  schemaVersion: 1,
  source: 'ai',
  generatedAt: '2026-11-26T12:00:00.000Z',
  angefragt: 4,
  bekannt: 3,
  summen: { personen: 3, aktiv: 2, lektionen: { abgeschlossen: 8, jePerson: 10 }, wiederholungenFaellig: 7 },
  benannt: [{ sub: 'a', lektionen: { completed: 4, total: 10 }, wiederholungenFaellig: 2, letzteAktivitaet: '2026-11-25' }],
};
const ERWARTET = { source: 'ai' as const, angefragt: 4, benanntErlaubt: new Set(['a']) };

test('nimmt eine vertragsgemäße Antwort an', () => {
  const q = pruefeTeamQuelle(GUELTIG, ERWARTET);
  assert.equal(q.summen?.personen, 3);
  assert.equal(q.benannt[0]?.letzteAktivitaet, '2026-11-25');
});

test('nimmt eine Antwort ohne Summen an (weniger als drei bekannt)', () => {
  const q = pruefeTeamQuelle({ ...GUELTIG, bekannt: 2, summen: null }, ERWARTET);
  assert.equal(q.summen, null);
});

const ungueltig: Array<[string, unknown]> = [
  ['Summen unter drei Personen', { ...GUELTIG, bekannt: 2, summen: { ...GUELTIG.summen, personen: 2 } }],
  ['Einzelwerte ohne Einwilligung', { ...GUELTIG, benannt: [{ ...GUELTIG.benannt[0], sub: 'b' }] }],
  ['Uhrzeit statt Tag', { ...GUELTIG, benannt: [{ ...GUELTIG.benannt[0], letzteAktivitaet: '2026-11-25T08:00:00Z' }] }],
  ['zusätzliches Feld', { ...GUELTIG, versuche: [] }],
  ['Feld je Person zu viel', { ...GUELTIG, benannt: [{ ...GUELTIG.benannt[0], code: 'x' }] }],
  ['fremde Quelle', { ...GUELTIG, source: 'sql' }],
  ['fremde Version', { ...GUELTIG, schemaVersion: 3 }],
  ['Version 2 ohne Katalog', { ...GUELTIG, schemaVersion: 2 }],
  ['Anzahl passt nicht zur Anfrage', { ...GUELTIG, angefragt: 5 }],
  ['mehr Lektionen als vorhanden', { ...GUELTIG, benannt: [{ ...GUELTIG.benannt[0], lektionen: { completed: 11, total: 10 } }] }],
  ['doppelte Person', { ...GUELTIG, benannt: [GUELTIG.benannt[0], GUELTIG.benannt[0]] }],
  ['kein Objekt', 'text'],
];

for (const [fall, koerper] of ungueltig) {
  test(`lehnt ab: ${fall}`, () => {
    assert.throws(() => pruefeTeamQuelle(koerper, ERWARTET), TeamQuellenFehler);
  });
}

const V2 = {
  ...GUELTIG,
  schemaVersion: 2,
  katalog: [{ slug: 'ki-verantwortung', titel: 'KI verantwortungsvoll einsetzen', lektionen: 4 }],
  summen: { ...GUELTIG.summen, module: [{ slug: 'ki-verantwortung', abgeschlossen: 5 }] },
  benannt: [{ ...GUELTIG.benannt[0], module: [{ slug: 'ki-verantwortung', completed: 4 }] }],
};

test('E5.7: Version 2 bringt Katalog und Stand je Modul mit', () => {
  const q = pruefeTeamQuelle(V2, ERWARTET);
  assert.deepEqual(q.katalog, V2.katalog);
  assert.deepEqual(q.summen?.module, [{ slug: 'ki-verantwortung', abgeschlossen: 5 }]);
  assert.deepEqual(q.benannt[0]?.module, [{ slug: 'ki-verantwortung', completed: 4 }]);
  assert.equal(pruefeTeamQuelle(GUELTIG, ERWARTET).katalog, undefined);
});

const ungueltigV2: Array<[string, unknown]> = [
  ['Modul außerhalb des Katalogs', { ...V2, benannt: [{ ...V2.benannt[0], module: [{ slug: 'fremd', completed: 1 }] }] }],
  ['mehr Lektionen im Modul als vorhanden', { ...V2, benannt: [{ ...V2.benannt[0], module: [{ slug: 'ki-verantwortung', completed: 5 }] }] }],
  ['Summe je Modul über dem Möglichen', { ...V2, summen: { ...V2.summen, module: [{ slug: 'ki-verantwortung', abgeschlossen: 13 }] } }],
  ['Titel mit Steuerzeichen', { ...V2, katalog: [{ ...V2.katalog[0], titel: 'KI\nX' }] }],
  ['doppeltes Modul im Katalog', { ...V2, katalog: [V2.katalog[0], V2.katalog[0]] }],
  ['Feld im Katalog zu viel', { ...V2, katalog: [{ ...V2.katalog[0], inhalt: 'x' }] }],
];

for (const [fall, koerper] of ungueltigV2) {
  test(`E5.7: lehnt ab – ${fall}`, () => {
    assert.throws(() => pruefeTeamQuelle(koerper, ERWARTET), TeamQuellenFehler);
  });
}
