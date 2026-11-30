import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orgStatusAusAbo, PREIS_SCHLUESSEL, pruefeBestellung, zahlweiseAusIntervall } from './regeln.ts';

const gut = { zahlweise: 'jaehrlich', plaetze: '5', firma: '  SBS   Deutschland ', ustId: 'de 123 456 789', alsUnternehmen: 'on' };

test('Bestellung: bereinigt und geprüft', () => {
  assert.deepEqual(pruefeBestellung(gut, 0), {
    ok: true,
    bestellung: { zahlweise: 'jaehrlich', plaetze: 5, firma: 'SBS Deutschland', ustId: 'DE123456789' },
  });
  assert.equal((pruefeBestellung({ ...gut, ustId: '' }, 0) as { bestellung: { ustId: null } }).bestellung.ustId, null);
});

test('Bestellung: Zahlweise, Plätze, Firma, USt-IdNr. und Bestätigung als Unternehmen', () => {
  const grund = (e: Record<string, unknown>, belegt = 0) => (pruefeBestellung({ ...gut, ...e }, belegt) as { grund: string }).grund;
  assert.match(grund({ zahlweise: 'woechentlich' }), /jährlich oder monatlich/);
  assert.match(grund({ plaetze: '2' }), /3 bis 49 Plätze/);
  assert.match(grund({ plaetze: '50' }), /Angebot für Unternehmen/);
  assert.match(grund({ plaetze: '4.5' }), /Plätze/);
  assert.match(grund({ plaetze: '5' }, 7), /7 bis 49 Plätze; 7 Lernende/);
  assert.equal(pruefeBestellung({ ...gut, plaetze: '7' }, 7).ok, true);
  assert.match(grund({ firma: 'X' }), /Namen eures Unternehmens/);
  assert.match(grund({ ustId: 'ATU12345678' }), /USt-IdNr\./);
  assert.match(grund({ alsUnternehmen: undefined }), /nur für Unternehmen/);
});

test('Organisationsstatus folgt dem Abo, nie Löschen', () => {
  for (const s of ['active', 'trialing', 'past_due']) assert.equal(orgStatusAusAbo(s, 'TRIAL'), 'ACTIVE');
  for (const s of ['canceled', 'unpaid', 'incomplete_expired', 'paused']) assert.equal(orgStatusAusAbo(s, 'ACTIVE'), 'SUSPENDED');
  assert.equal(orgStatusAusAbo('incomplete', 'TRIAL'), 'TRIAL');
  assert.equal(orgStatusAusAbo('irgendwas', 'ACTIVE'), 'ACTIVE');
});

test('Zahlweise und Preisschlüssel', () => {
  assert.equal(zahlweiseAusIntervall('year'), 'jaehrlich');
  assert.equal(zahlweiseAusIntervall('month'), 'monatlich');
  assert.equal(zahlweiseAusIntervall('week'), null);
  assert.deepEqual(PREIS_SCHLUESSEL, { jaehrlich: 'lernpfade_team_jaehrlich', monatlich: 'lernpfade_team_monatlich' });
});
