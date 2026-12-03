import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orgStatusAusAbo, PREIS_SCHLUESSEL, pruefeBestellung, zahlweiseAusIntervall } from './regeln.ts';

const gut = {
  zahlweise: 'jaehrlich',
  plaetze: '5',
  firma: '  SBS   Deutschland ',
  strasse: 'In der Dell 19',
  plz: '69469',
  ort: 'Weinheim',
  land: 'DE',
  ustId: 'de 123 456 789',
  alsUnternehmen: 'on',
};

test('Bestellung: bereinigt und geprüft, mit Rechnungsdaten', () => {
  assert.deepEqual(pruefeBestellung(gut, 0), {
    ok: true,
    bestellung: {
      zahlweise: 'jaehrlich',
      plaetze: 5,
      rechnung: {
        firma: 'SBS Deutschland',
        strasse: 'In der Dell 19',
        plz: '69469',
        ort: 'Weinheim',
        land: 'DE',
        ustId: 'DE123456789',
        steuerfall: 'inland',
      },
    },
  });
  const ohne = pruefeBestellung({ ...gut, ustId: '' }, 0);
  assert.equal(ohne.ok && ohne.bestellung.rechnung.ustId, null);
});

test('Bestellung: Zahlweise, Plätze, Rechnungsdaten und Bestätigung als Unternehmen', () => {
  const grund = (e: Record<string, unknown>, belegt = 0) => (pruefeBestellung({ ...gut, ...e }, belegt) as { grund: string }).grund;
  assert.match(grund({ zahlweise: 'woechentlich' }), /jährlich oder monatlich/);
  assert.match(grund({ plaetze: '2' }), /3 bis 49 Plätze/);
  assert.match(grund({ plaetze: '50' }), /Angebot für Unternehmen/);
  assert.match(grund({ plaetze: '4.5' }), /Plätze/);
  assert.match(grund({ plaetze: '5' }, 7), /7 bis 49 Plätze; 7 Lernende/);
  assert.equal(pruefeBestellung({ ...gut, plaetze: '7' }, 7).ok, true);
  assert.match(grund({ firma: 'X' }), /Namen eures Unternehmens/);
  assert.match(grund({ ustId: 'ATU12345678' }), /USt-IdNr\. passt nicht zu Deutschland/);
  assert.match(grund({ land: 'CH' }), /Sitz in der EU.*info@sbsdeutschland\.com/);
  assert.match(grund({ alsUnternehmen: undefined }), /nur für Unternehmen/);
  const at = pruefeBestellung({ ...gut, land: 'AT', plz: '1010', ort: 'Wien', ustId: 'ATU12345678' }, 0);
  assert.equal(at.ok && at.bestellung.rechnung.steuerfall, 'reverse_charge');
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
