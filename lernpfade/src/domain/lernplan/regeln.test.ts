import assert from 'node:assert/strict';
import test from 'node:test';
import { eintragsStatus, eintragsZielText, heuteTag, pruefeEintrag, standFuerEintrag, zielText } from './regeln.ts';

const JETZT = new Date('2026-11-26T12:00:00Z');

test('Eintrag: Pfad, Ziel oder „alle“, Fälligkeit als Tag', () => {
  assert.deepEqual(pruefeEintrag({ pfad: 'ai', ziel: '10', alle: null, faellig: '2027-01-15' }, JETZT), {
    ok: true,
    eintrag: { pfad: 'ai', ziel: 10, faellig: '2027-01-15', modul: null },
  });
  assert.deepEqual(pruefeEintrag({ pfad: 'sql', ziel: '', alle: 'on', faellig: '' }, JETZT), {
    ok: true,
    eintrag: { pfad: 'sql', ziel: null, faellig: null, modul: null },
  });
});

test('Eintrag: unzulässige Eingaben werden mit Grund abgelehnt', () => {
  const nein = (e: Record<string, unknown>) =>
    pruefeEintrag({ pfad: 'ai', ziel: '5', alle: null, faellig: '', ...e }, JETZT).ok;
  assert.equal(nein({ pfad: 'rust' }), false);
  assert.equal(nein({ ziel: '0' }), false);
  assert.equal(nein({ ziel: '1001' }), false);
  assert.equal(nein({ ziel: '2.5' }), false);
  assert.equal(nein({ faellig: '2026-02-30' }), false);
  assert.equal(nein({ faellig: '2026-11-25' }), false);
  assert.equal(nein({ faellig: '2032-01-01' }), false);
  assert.equal(nein({ faellig: '2026-11-26' }), true);
});

test('heute ist der Kalendertag in Deutschland', () => {
  assert.equal(heuteTag(new Date('2026-11-26T23:30:00Z')), '2026-11-27');
  assert.equal(heuteTag(new Date('2026-07-01T21:59:00Z')), '2026-07-01');
});

test('Status: erreicht, offen, überfällig (erst am Tag danach), noch nicht begonnen', () => {
  const eintrag = { ziel: 5, faellig: '2026-12-31' };
  assert.equal(eintragsStatus(eintrag, { abgeschlossen: 5, gesamt: 20 }, '2026-12-01'), 'erreicht');
  assert.equal(eintragsStatus(eintrag, { abgeschlossen: 4, gesamt: 20 }, '2026-12-31'), 'offen');
  assert.equal(eintragsStatus(eintrag, { abgeschlossen: 4, gesamt: 20 }, '2027-01-01'), 'ueberfaellig');
  assert.equal(eintragsStatus(eintrag, null, '2026-12-01'), 'nicht-begonnen');
  assert.equal(eintragsStatus(eintrag, null, '2027-01-01'), 'ueberfaellig');
  // Erreicht bleibt erreicht, auch nach der Fälligkeit.
  assert.equal(eintragsStatus(eintrag, { abgeschlossen: 6, gesamt: 20 }, '2027-02-01'), 'erreicht');
});

test('Status: „alle Lektionen“ heißt alle des Pfads; ohne Fälligkeit nie überfällig', () => {
  const alle = { ziel: null, faellig: null };
  assert.equal(eintragsStatus(alle, { abgeschlossen: 20, gesamt: 20 }, '2030-01-01'), 'erreicht');
  assert.equal(eintragsStatus(alle, { abgeschlossen: 19, gesamt: 20 }, '2030-01-01'), 'offen');
  assert.equal(eintragsStatus(alle, { abgeschlossen: 0, gesamt: 0 }, '2030-01-01'), 'offen');
  assert.equal(zielText(null), 'alle Lektionen');
  assert.equal(zielText(1), '1 Lektion');
  assert.equal(zielText(12), '12 Lektionen');
});

const KATALOG = [
  { slug: 'ki-grundlagen', titel: 'KI-Grundlagen', lektionen: 5 },
  { slug: 'ki-verantwortung', titel: 'KI verantwortungsvoll einsetzen', lektionen: 4 },
];

test('E5.7: Modulziel – Titel aus dem Katalog, Ziel sind alle Lektionen des Moduls', () => {
  assert.deepEqual(
    pruefeEintrag({ pfad: 'ai', ziel: '3', alle: null, faellig: '', modul: 'ki-verantwortung' }, JETZT, KATALOG),
    {
      ok: true,
      eintrag: { pfad: 'ai', ziel: null, faellig: null, modul: { slug: 'ki-verantwortung', titel: 'KI verantwortungsvoll einsetzen' } },
    },
  );
  // Leere Auswahl heißt: ganzer Pfad.
  const ganz = pruefeEintrag({ pfad: 'ai', ziel: '3', alle: null, faellig: '', modul: '' }, JETZT, KATALOG);
  assert.ok(ganz.ok && ganz.eintrag.modul === null && ganz.eintrag.ziel === 3);
});

test('E5.7: Modulziel ohne Katalog oder mit fremder Kennung wird abgelehnt', () => {
  const ohne = pruefeEintrag({ pfad: 'ai', ziel: '', alle: null, faellig: '', modul: 'ki-verantwortung' }, JETZT, null);
  assert.ok(!ohne.ok && /gerade nicht abrufbar/.test(ohne.grund));
  const fremd = pruefeEintrag({ pfad: 'ai', ziel: '', alle: null, faellig: '', modul: 'erfunden' }, JETZT, KATALOG);
  assert.ok(!fremd.ok && /nicht \(mehr\)/.test(fremd.grund));
});

test('E5.7: Ziel in Worten und Stand je Modul', () => {
  assert.equal(eintragsZielText({ ziel: 10, modul: null }), '10 Lektionen');
  assert.equal(eintragsZielText({ ziel: null, modul: { slug: 'x', titel: 'Prompts' } }), 'Modul „Prompts“');
  const quelle = {
    lektionen: { abgeschlossen: 6, gesamt: 20 },
    module: [{ slug: 'ki-verantwortung', abgeschlossen: 4, gesamt: 4 }],
  };
  assert.deepEqual(standFuerEintrag({ modul: null }, quelle), { abgeschlossen: 6, gesamt: 20 });
  const modul = { slug: 'ki-verantwortung', titel: 'KI verantwortungsvoll einsetzen' };
  assert.deepEqual(standFuerEintrag({ modul }, quelle), { abgeschlossen: 4, gesamt: 4 });
  assert.equal(eintragsStatus({ ziel: null, faellig: null }, standFuerEintrag({ modul }, quelle), '2026-12-02'), 'erreicht');
  // Modul fehlt (oder die Quelle liefert keine Module): Stand unbekannt.
  assert.equal(standFuerEintrag({ modul: { slug: 'weg', titel: 'Weg' } }, quelle), null);
  assert.equal(standFuerEintrag({ modul }, { lektionen: { abgeschlossen: 1, gesamt: 2 } }), null);
  assert.equal(standFuerEintrag({ modul }, null), null);
});
