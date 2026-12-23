import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { ROLLEN, type Person, type Rolle } from '../../domain/organisation/regeln.ts';
import * as abos from '../abrechnung/abos.ts';
import * as angebote from '../abrechnung/angebote.ts';
import * as erinnerungen from '../abrechnung/erinnerungen.ts';
import * as steuerpruefung from '../abrechnung/steuerpruefung.ts';
import type { Zahlungsdienst } from '../abrechnung/zahlungsdienst.ts';
import type { UstPruefung } from '../abrechnung/vies.ts';
import * as dienst from './dienst.ts';
import * as domains from './domains.ts';
import * as einladungsfrist from './einladungsfrist.ts';
import * as lernplan from './lernplan.ts';
import * as protokollfrist from './protokollfrist.ts';
import * as teams from './teams.ts';
import * as teamstand from './teamstand.ts';
import * as teamstandZugang from './teamstand-zugang.ts';

/**
 * Rollenmatrix (Roadmap E09A, Tor AUTORISIERUNG): jede Funktion, die mit
 * einem Organisationskontext arbeitet, gegen jede Rolle der Organisation,
 * mit und ohne zweiten Faktor. Die erwarteten Rollen stehen hier ausdrücklich
 * und werden nicht aus der Rechtetabelle abgeleitet; sonst prüfte die Tabelle
 * sich selbst.
 *
 * Standard verweigert: Die letzten beiden Tests lesen die Module und die
 * Ordner. Jede neue Funktion und jede neue Datei muss hier eingeordnet
 * werden, in die Matrix oder mit Grund in die Liste ohne Rollenprüfung.
 * Sonst wird die Prüfung rot.
 */
const adresse = process.env.TEST_DATABASE_URL;
if (!adresse) throw new Error('TEST_DATABASE_URL fehlt (Postgres mit angewandten Migrationen).');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: adresse }) });

const JETZT = new Date('2026-12-10T12:00:00Z');

const person = (n: number, name: string, zweiFaktoren: boolean): Person => ({
  sub: `sub-${n}`,
  name,
  email: `person${n}@firma.de`,
  emailBestaetigt: true,
  zweiFaktoren,
});
const ADMIN = person(1, 'Ada Admin', true);
const LEHRKRAFT = person(2, 'Lea Lehrkraft', true);
const LERNEND = person(3, 'Lio Lernend', false);
const SUB: Readonly<Record<Rolle, string>> = { ADMIN: ADMIN.sub, TEACHER: LEHRKRAFT.sub, LEARNER: LERNEND.sub };

type Aufbau = {
  k: dienst.OrgKontext;
  teamId: string;
  teamKuerzel: string;
  zweitesTeamId: string;
  teamMitgliedId: string;
  mitgliedLernendId: string;
  mitgliedLehrkraftId: string;
  einladungId: string;
  planId: string;
  eintragId: string;
  domainId: string;
};

/** Eine Organisation mit je einer Person pro Rolle und allem, was die Matrix braucht. */
async function aufbau(): Promise<Aufbau> {
  const angelegt = await dienst.legeAn(db, ADMIN, 'Muster GmbH', JETZT);
  const k = (await dienst.kontext(db, ADMIN.sub, (angelegt as { kuerzel: string }).kuerzel, JETZT))!;
  const t = await teams.legeTeamAn(db, k, ADMIN, 'Vertrieb');
  const teamKuerzel = (t as { kuerzel: string }).kuerzel;
  const teamId = (await teams.team(db, k, ADMIN, teamKuerzel))!.id;
  const t2 = await teams.legeTeamAn(db, k, ADMIN, 'Support');
  const zweitesTeamId = (await teams.team(db, k, ADMIN, (t2 as { kuerzel: string }).kuerzel))!.id;

  for (const [p, rolle, team] of [
    [LEHRKRAFT, 'TEACHER', undefined],
    [LERNEND, 'LEARNER', teamId],
  ] as const) {
    const e = await dienst.ladeEin(db, k, ADMIN, { rolle, maxNutzungen: 1, team });
    assert.equal((await dienst.loeseEin(db, p, (e as { token: string }).token, JETZT)).ok, true);
  }
  await dienst.ladeEin(db, k, ADMIN, { rolle: 'LEARNER', maxNutzungen: 5 }, JETZT);

  await lernplan.legePlanAn(db, k, ADMIN, teamId, 'Q1');
  const planId = (await lernplan.planDesTeams(db, k, ADMIN, teamId))!.id;
  for (const pfad of ['python', 'sql']) {
    await lernplan.fuegeEintragHinzu(db, k, ADMIN, planId, { pfad, ziel: '3', alle: null, faellig: '' }, JETZT);
  }
  const eintragId = (await lernplan.planDesTeams(db, k, ADMIN, teamId))!.eintraege[1]!.id;

  await domains.fuegeDomainHinzu(db, k, ADMIN, 'muster-firma.de');
  const domainId = (await domains.domainsVon(db, k, ADMIN))[0]!.id;

  await db.offerRequest.create({
    data: { organizationId: k.organisationId, seats: 60, requestedBySub: ADMIN.sub, requestedByName: ADMIN.name },
  });
  await db.billingSubscription.create({
    data: {
      organizationId: k.organisationId,
      stripeSubscriptionId: 'sub_matrix',
      status: 'active',
      interval: 'month',
      quantity: 10,
      testMode: true,
    },
  });

  const u = await dienst.uebersicht(db, k, ADMIN, JETZT);
  const detail = (await teams.team(db, k, ADMIN, teamKuerzel))!;
  return {
    k,
    teamId,
    teamKuerzel,
    zweitesTeamId,
    teamMitgliedId: detail.personen[0]!.teamMitgliedId,
    mitgliedLernendId: u.mitglieder.find((m) => m.rolle === 'LEARNER')!.id,
    mitgliedLehrkraftId: u.mitglieder.find((m) => m.rolle === 'TEACHER')!.id,
    einladungId: u.einladungen.find((e) => e.maxNutzungen === 5)!.id,
    planId,
    eintragId,
    domainId,
  };
}

/**
 * Dienste nach außen (Stripe, VIES, Mail). Die Matrix ruft sie nie auf: Wer
 * die Prüfung besteht, endet vorher, weil die Organisation schon ein Abo
 * hat. Ein Aufruf ließe den Test rot werden.
 */
const nieAufrufen = <T extends object>(name: string): T =>
  new Proxy({} as T, {
    get: (_ziel, eigenschaft) => {
      throw new Error(`${name}.${String(eigenschaft)} darf in der Matrix nicht aufgerufen werden`);
    },
  });
const ZAHLUNG = nieAufrufen<Zahlungsdienst>('Zahlungsdienst');
const UST = nieAufrufen<UstPruefung>('UstPruefung');

const bestellung = {
  zahlweise: 'monatlich',
  plaetze: '10',
  firma: 'Muster GmbH',
  strasse: 'Weg 1',
  plz: '10115',
  ort: 'Berlin',
  land: 'DE',
  ustId: '',
};

type Aufruf = (k: dienst.OrgKontext, p: Person, a: Aufbau) => Promise<unknown>;
type Zeile = { funktion: (...args: never[]) => unknown; fall?: string; erlaubt: readonly Rolle[]; aufruf: Aufruf };

const A: readonly Rolle[] = ['ADMIN'];
const AL: readonly Rolle[] = ['ADMIN', 'TEACHER'];

const MATRIX: readonly Zeile[] = [
  // Mitglieder und Organisation
  { funktion: dienst.uebersicht, erlaubt: AL, aufruf: (k, p) => dienst.uebersicht(db, k, p, JETZT) },
  {
    funktion: dienst.ladeEin,
    fall: 'als Lernend',
    erlaubt: AL,
    aufruf: (k, p) => dienst.ladeEin(db, k, p, { rolle: 'LEARNER', maxNutzungen: 1 }, JETZT),
  },
  {
    funktion: dienst.ladeEin,
    fall: 'als Lehrkraft',
    erlaubt: A,
    aufruf: (k, p) => dienst.ladeEin(db, k, p, { rolle: 'TEACHER', maxNutzungen: 1 }, JETZT),
  },
  {
    funktion: dienst.ladeEin,
    fall: 'als Admin',
    erlaubt: A,
    aufruf: (k, p) => dienst.ladeEin(db, k, p, { rolle: 'ADMIN', maxNutzungen: 1 }, JETZT),
  },
  { funktion: dienst.widerrufe, erlaubt: AL, aufruf: (k, p, a) => dienst.widerrufe(db, k, p, a.einladungId) },
  {
    funktion: dienst.aendereRolle,
    erlaubt: A,
    aufruf: (k, p, a) => dienst.aendereRolle(db, k, p, a.mitgliedLernendId, 'TEACHER'),
  },
  { funktion: dienst.entferne, erlaubt: A, aufruf: (k, p, a) => dienst.entferne(db, k, p, a.mitgliedLernendId) },
  { funktion: dienst.benenneUm, erlaubt: A, aufruf: (k, p) => dienst.benenneUm(db, k, p, 'Muster Holding') },
  { funktion: dienst.protokoll, erlaubt: A, aufruf: (k, p) => dienst.protokoll(db, k, p) },
  // Teams
  { funktion: teams.teamsVon, erlaubt: AL, aufruf: (k, p) => teams.teamsVon(db, k, p) },
  { funktion: teams.legeTeamAn, erlaubt: AL, aufruf: (k, p) => teams.legeTeamAn(db, k, p, 'Einkauf') },
  { funktion: teams.team, erlaubt: AL, aufruf: (k, p, a) => teams.team(db, k, p, a.teamKuerzel) },
  {
    funktion: teams.fuegeHinzu,
    erlaubt: AL,
    aufruf: (k, p, a) => teams.fuegeHinzu(db, k, p, a.teamId, a.mitgliedLehrkraftId),
  },
  { funktion: teams.entferneAusTeam, erlaubt: AL, aufruf: (k, p, a) => teams.entferneAusTeam(db, k, p, a.teamMitgliedId) },
  { funktion: teams.archiviereTeam, erlaubt: AL, aufruf: (k, p, a) => teams.archiviereTeam(db, k, p, a.teamId, true) },
  {
    funktion: teamstand.teamStand,
    erlaubt: AL,
    aufruf: (k, p, a) =>
      teamstand.teamStand(db, k, p, a.teamId, {
        adressen: { python: null, sql: null, ai: null },
        token: async () => null,
        fetchImpl: async () => {
          throw new Error('Die Matrix fragt keine App.');
        },
      }),
  },
  // Lernpläne
  { funktion: lernplan.planDesTeams, erlaubt: AL, aufruf: (k, p, a) => lernplan.planDesTeams(db, k, p, a.teamId) },
  { funktion: lernplan.legePlanAn, erlaubt: AL, aufruf: (k, p, a) => lernplan.legePlanAn(db, k, p, a.zweitesTeamId, 'Q2') },
  {
    funktion: lernplan.fuegeEintragHinzu,
    erlaubt: AL,
    aufruf: (k, p, a) =>
      lernplan.fuegeEintragHinzu(db, k, p, a.planId, { pfad: 'ai', ziel: '2', alle: null, faellig: '' }, JETZT),
  },
  { funktion: lernplan.entferneEintrag, erlaubt: AL, aufruf: (k, p, a) => lernplan.entferneEintrag(db, k, p, a.eintragId) },
  {
    funktion: lernplan.verschiebeEintrag,
    erlaubt: AL,
    aufruf: (k, p, a) => lernplan.verschiebeEintrag(db, k, p, a.eintragId, 'hoch'),
  },
  { funktion: lernplan.loeschePlan, erlaubt: AL, aufruf: (k, p, a) => lernplan.loeschePlan(db, k, p, a.planId) },
  // Domains
  { funktion: domains.domainsVon, erlaubt: A, aufruf: (k, p) => domains.domainsVon(db, k, p) },
  { funktion: domains.fuegeDomainHinzu, erlaubt: A, aufruf: (k, p) => domains.fuegeDomainHinzu(db, k, p, 'zweite-firma.de') },
  {
    funktion: domains.pruefeDomainEintrag,
    erlaubt: A,
    aufruf: (k, p, a) => domains.pruefeDomainEintrag(db, k, p, a.domainId, async () => [], JETZT),
  },
  {
    funktion: domains.schalteDomainBeitritt,
    erlaubt: A,
    aufruf: (k, p, a) => domains.schalteDomainBeitritt(db, k, p, a.domainId, false),
  },
  { funktion: domains.entferneDomain, erlaubt: A, aufruf: (k, p, a) => domains.entferneDomain(db, k, p, a.domainId) },
  // Abrechnung
  { funktion: abos.aboUebersicht, erlaubt: A, aufruf: (k, p) => abos.aboUebersicht(db, k, p) },
  {
    funktion: abos.starteBestellung,
    erlaubt: A,
    aufruf: (k, p) =>
      abos.starteBestellung(db, k, p, bestellung as never, ZAHLUNG, { erfolg: '/ok', abbruch: '/ab' }, {
        steuersatzId: null,
        ustPruefung: UST,
      }),
  },
  { funktion: abos.oeffnePortal, erlaubt: A, aufruf: (k, p) => abos.oeffnePortal(db, k, p, ZAHLUNG, '/zurueck') },
  { funktion: angebote.offeneAnfrage, erlaubt: A, aufruf: (k, p) => angebote.offeneAnfrage(db, k, p) },
  {
    funktion: angebote.fordereAngebotAn,
    erlaubt: A,
    aufruf: (k, p) =>
      angebote.fordereAngebotAn(db, k, p, { plaetze: '60' } as never, ZAHLUNG, UST, { mail: null, adresse: '/' }),
  },
  { funktion: angebote.zieheAnfrageZurueck, erlaubt: A, aufruf: (k, p) => angebote.zieheAnfrageZurueck(db, k, p, null) },
];

/**
 * Ohne Rollenprüfung, mit Grund. Wer hier etwas einträgt, muss sagen, warum
 * die Funktion keine Rolle braucht.
 */
const OHNE_ROLLENPRUEFUNG: ReadonlyMap<unknown, string> = new Map<unknown, string>([
  [dienst.OrganisationsFehler, 'Fehlerklasse'],
  [dienst.hashToken, 'Hilfsfunktion ohne Daten'],
  [dienst.protokolliere, 'schreibt nur; prüfen müssen die Aufrufer, und die stehen in der Matrix'],
  [dienst.sperre, 'Sperre innerhalb einer Transaktion'],
  [dienst.verlange, 'die Prüfstelle selbst'],
  [dienst.kontext, 'löst die Rolle aus der Mitgliedschaft auf; ohne Mitgliedschaft null (Isolationssuite)'],
  [dienst.beendeTestphase, 'Systemvorgang beim ersten Aufruf nach dem Ende der Testphase'],
  [dienst.lageDerOrganisation, 'nur Vertragslage, kein Personenbezug; die Seite zeigt sie nur Verwaltenden'],
  [dienst.organisationenVon, 'eigene Mitgliedschaften der angemeldeten Person'],
  [dienst.aktualisiereAnzeigename, 'eigene Zeilen der angemeldeten Person'],
  [dienst.legeAn, 'jede Person mit zweitem Faktor; eigene Prüfung im Dienst'],
  [dienst.einladungVorschau, 'wer den Token kennt; zeigt nur Name, Rolle, Team'],
  [dienst.loeseEin, 'wer den Token kennt; Urteil in urteileUeberEinloesung'],
  [dienst.verlasse, 'eigene Mitgliedschaft'],
  [dienst.beendeMitgliedschaften, 'Systemvorgang: Konto gelöscht, nur nach dem signierten Ereignis des Kontos oder belegt im Abgleich'],
  [teams.eigeneTeams, 'eigene Teamzugehörigkeiten'],
  [teams.setzeFreigabe, 'eigene Einwilligung; personengebunden (Isolationssuite)'],
  [lernplan.eigeneLernplaene, 'Lernpläne der eigenen Teams'],
  [domains.domainAngebote, 'Angebote zur eigenen Adresse'],
  [domains.treteUeberDomainBei, 'eigene bestätigte Adresse; Urteil in urteileUeberDomainBeitritt'],
  [teamstand.frageTeamQuelleAb, 'Abfrage an die Apps, erst nach der Prüfung in teamStand'],
  [teamstandZugang.teamstandEingerichtet, 'Schalter ohne Daten'],
  [teamstandZugang.ladeTeamStand, 'Hülle um teamStand mit den echten Abhängigkeiten'],
  [teamstandZugang.ladeModulKatalog, 'Modulkatalog eines Pfads, ohne Personen'],
  [abos.verarbeiteEreignis, 'Stripe-Ereignis, nur mit gültiger Signatur'],
  [steuerpruefung.pruefeUmsatzsteuer, 'Hilfsfunktion nach der Prüfung in starteBestellung und fordereAngebotAn'],
  [erinnerungen.testphaseLauf, 'geplanter Lauf ohne Person'],
  [protokollfrist.protokollGrenze, 'Rechnung ohne Daten'],
  [protokollfrist.abgelaufeneProtokolleintraegeLoeschen, 'geplanter Lauf ohne Person; löscht allein nach Alter'],
  [protokollfrist.protokollLauf, 'geplanter Lauf ohne Person'],
  [protokollfrist.starteProtokollLauf, 'startet den geplanten Lauf'],
  [einladungsfrist.einladungsGrenze, 'Rechnung ohne Daten'],
  [einladungsfrist.erledigteAdressenLoeschen, 'geplanter Lauf ohne Person; nur erledigte Einladungen'],
  [einladungsfrist.alteEinladungenLoeschen, 'geplanter Lauf ohne Person; löscht allein nach Ablauf'],
  [einladungsfrist.einladungsLauf, 'geplanter Lauf ohne Person'],
  [einladungsfrist.starteEinladungsLauf, 'startet den geplanten Lauf'],
]);

/** Module mit Organisationsdaten; jede ihrer Funktionen steht in der Matrix oder oben. */
const MODULE: Readonly<Record<string, Record<string, unknown>>> = {
  'organisation/dienst.ts': dienst,
  'organisation/teams.ts': teams,
  'organisation/lernplan.ts': lernplan,
  'organisation/domains.ts': domains,
  'organisation/teamstand.ts': teamstand,
  'organisation/teamstand-zugang.ts': teamstandZugang,
  'organisation/protokollfrist.ts': protokollfrist,
  'organisation/einladungsfrist.ts': einladungsfrist,
  'abrechnung/abos.ts': abos,
  'abrechnung/angebote.ts': angebote,
  'abrechnung/steuerpruefung.ts': steuerpruefung,
  'abrechnung/erinnerungen.ts': erinnerungen,
};

/** Dateien ohne Organisationsdaten, mit Grund. */
const OHNE_ORGANISATIONSDATEN: Readonly<Record<string, string>> = {
  'organisation/datenbank.ts': 'Verbindung zur Datenbank',
  'organisation/dienstkonto.ts': 'Token des Dienstkontos für Team-Quelle und Konto',
  'organisation/dns.ts': 'DNS-Abfrage',
  'organisation/pruefpflicht.ts': 'Verzeichnis der prüfpflichtigen Vorgänge, nur Konstanten',
  'organisation/zugang.ts': 'Sitzung und Datenbank für Seiten und Aktionen',
  'abrechnung/konfig.ts': 'Einstellungen der Abrechnung',
  'abrechnung/stripe-dienst.ts': 'Anbindung an Stripe',
  'abrechnung/vies.ts': 'Anbindung an VIES',
  'abrechnung/zahlungsdienst.ts': 'Schnittstelle des Zahlungsdienstes',
  'abrechnung/zeitplan.ts': 'Zeitplan der Erinnerungen',
};

type Ausgang = 'erlaubt' | 'verboten' | 'zweiter-faktor';

async function ausgang(aufruf: () => Promise<unknown>): Promise<Ausgang> {
  try {
    await aufruf();
    return 'erlaubt';
  } catch (fehler) {
    if (fehler instanceof dienst.OrganisationsFehler && (fehler.code === 'verboten' || fehler.code === 'zweiter-faktor')) {
      return fehler.code;
    }
    throw fehler;
  }
}

/** Was erwartet wird: verboten ohne Recht; mit Recht, aber ohne zweiten Faktor, „zweiter-faktor“. */
function erwartet(zeile: Zeile, rolle: Rolle, zweiFaktoren: boolean): Ausgang {
  if (!zeile.erlaubt.includes(rolle)) return 'verboten';
  return rolle !== 'LEARNER' && !zweiFaktoren ? 'zweiter-faktor' : 'erlaubt';
}

const FAELLE: ReadonlyArray<{ rolle: Rolle; zweiFaktoren: boolean }> = ROLLEN.flatMap((rolle) => [
  { rolle, zweiFaktoren: true },
  { rolle, zweiFaktoren: false },
]);

before(async () => db.$connect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
});
after(async () => db.$disconnect());

for (const zeile of MATRIX) {
  test(`Matrix: ${zeile.funktion.name}${zeile.fall ? ` (${zeile.fall})` : ''} nur für ${zeile.erlaubt.join(', ')}`, async () => {
    const ist: string[] = [];
    const soll: string[] = [];
    for (const { rolle, zweiFaktoren } of FAELLE) {
      await db.$executeRawUnsafe('TRUNCATE organizations CASCADE');
      const a = await aufbau();
      const k = (await dienst.kontext(db, SUB[rolle], a.k.kuerzel, JETZT))!;
      assert.equal(k.rolle, rolle);
      const p: Person = { ...[ADMIN, LEHRKRAFT, LERNEND].find((x) => x.sub === SUB[rolle])!, zweiFaktoren };
      const fall = `${rolle}${zweiFaktoren ? ' mit' : ' ohne'} 2FA`;
      ist.push(`${fall}: ${await ausgang(() => zeile.aufruf(k, p, a))}`);
      soll.push(`${fall}: ${erwartet(zeile, rolle, zweiFaktoren)}`);
    }
    assert.deepEqual(ist, soll);
  });
}

test('Standard verweigert: jede Funktion der Organisationsmodule ist eingeordnet', () => {
  const inMatrix = new Set<unknown>(MATRIX.map((z) => z.funktion));
  const fehlt: string[] = [];
  for (const [datei, modul] of Object.entries(MODULE)) {
    for (const [name, wert] of Object.entries(modul)) {
      if (typeof wert !== 'function') continue;
      if (!inMatrix.has(wert) && !OHNE_ROLLENPRUEFUNG.has(wert)) fehlt.push(`${datei}: ${name}`);
    }
  }
  assert.deepEqual(fehlt, [], 'Neue Funktionen in die Matrix aufnehmen oder mit Grund ohne Rollenprüfung führen');
  for (const [wert, grund] of OHNE_ROLLENPRUEFUNG) {
    assert.ok(grund.length > 5, `Grund fehlt für ${(wert as { name?: string }).name}`);
    assert.ok(!inMatrix.has(wert), `${(wert as { name?: string }).name} steht doppelt`);
  }
});

test('Standard verweigert: jede Datei unter organisation/ und abrechnung/ ist eingeordnet', () => {
  const dateien = ['organisation', 'abrechnung'].flatMap((ordner) =>
    readdirSync(new URL(`../${ordner}/`, import.meta.url))
      .filter((d) => d.endsWith('.ts') && !d.endsWith('.test.ts'))
      .map((d) => `${ordner}/${d}`),
  );
  const offen = dateien.filter((d) => !(d in MODULE) && !(d in OHNE_ORGANISATIONSDATEN));
  assert.deepEqual(offen, [], 'Neue Dateien in MODULE aufnehmen oder mit Grund ohne Organisationsdaten führen');
  const verwaist = [...Object.keys(MODULE), ...Object.keys(OHNE_ORGANISATIONSDATEN)].filter((d) => !dateien.includes(d));
  assert.deepEqual(verwaist, [], 'Eingeordnete Dateien, die es nicht mehr gibt');
});
