'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  aendereRolle,
  benenneUm,
  entferne,
  kontext,
  ladeEin,
  legeAn,
  loeseEin,
  OrganisationsFehler,
  verlasse,
  widerrufe,
} from '@/server/organisation/dienst';
import {
  archiviereTeam,
  entferneAusTeam,
  fuegeHinzu,
  legeTeamAn,
  setzeFreigabe,
} from '@/server/organisation/teams';
import { entferneEintrag, fuegeEintragHinzu, legePlanAn, loeschePlan, verschiebeEintrag } from '@/server/organisation/lernplan';
import { ladeModulKatalog } from '@/server/organisation/teamstand-zugang';
import { PFADE, type Pfad } from '@/domain/lernplan/regeln';
import {
  entferneDomain,
  fuegeDomainHinzu,
  pruefeDomainEintrag,
  schalteDomainBeitritt,
  treteUeberDomainBei,
} from '@/server/organisation/domains';
import { anmeldeAdresse, orgZugang } from '@/server/organisation/zugang';
import { EINLOESUNG_TEXT } from '@/domain/organisation/regeln';
import { DOMAIN_BEITRITT_TEXT } from '@/domain/organisation/domain';
import { oeffnePortal, starteBestellung } from '@/server/abrechnung/abos';
import { abrechnungFuer, abrechnungKonfigAus } from '@/server/abrechnung/konfig';
import { stripeDienst } from '@/server/abrechnung/stripe-dienst';
import { viesPruefung } from '@/server/abrechnung/vies';
import { fordereAngebotAn, zieheAnfrageZurueck } from '@/server/abrechnung/angebote';
import { scalewayVersand, versandKonfigAus } from '@/server/mail/versand';
import { ANBIETER } from '@/lib/rechtliches';

/**
 * Server-Aktionen der Organisationen (E5.1). Jede Aktion prüft selbst:
 * Anmeldung, Mitgliedschaft und Recht (im Dienst). Server-Aktionen sind über
 * direkte POST-Anfragen erreichbar; die Seite allein schützt nichts.
 */

export type Antwort = { meldung?: string; erfolg?: string; link?: string };

const NICHT_EINGERICHTET = 'Organisationen sind hier nicht eingerichtet.';

async function angemeldet(ziel: string) {
  const zugang = await orgZugang();
  if (!zugang) throw new Error(NICHT_EINGERICHTET);
  if (!zugang.person) redirect(anmeldeAdresse(ziel));
  return { ...zugang, person: zugang.person };
}

async function mitKontext(kuerzel: string) {
  const zugang = await angemeldet(`/organisation/${kuerzel}`);
  const k = await kontext(zugang.db, zugang.person.sub, kuerzel);
  if (!k) throw new OrganisationsFehler('nicht-gefunden', 'Du bist nicht Mitglied dieser Organisation.');
  return { ...zugang, k };
}

function alsAntwort(fehler: unknown): Antwort {
  if (fehler instanceof OrganisationsFehler) return { meldung: fehler.message };
  throw fehler;
}

export async function legeAnAktion(_vorher: Antwort, daten: FormData): Promise<Antwort> {
  const { db, person } = await angemeldet('/organisation');
  let kuerzel: string;
  try {
    const ergebnis = await legeAn(db, person, daten.get('name'));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    kuerzel = ergebnis.kuerzel;
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  redirect(`/organisation/${kuerzel}`);
}

export async function ladeEinAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k, konto } = await mitKontext(kuerzel);
    const ergebnis = await ladeEin(db, k, person, {
      rolle: daten.get('rolle'),
      email: daten.get('email') ?? undefined,
      maxNutzungen: daten.get('maxNutzungen') ?? 1,
      team: daten.get('team') ?? undefined,
    });
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return {
      erfolg: 'Einladung erstellt. Den Link siehst du nur jetzt – kopiere ihn und gib ihn weiter.',
      link: `${konto.basis}/einladung/${ergebnis.token}`,
    };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function widerrufeAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    await widerrufe(db, k, person, String(daten.get('einladung') ?? ''));
    refresh();
    return { erfolg: 'Einladung zurückgezogen.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function aendereRolleAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await aendereRolle(db, k, person, String(daten.get('mitglied') ?? ''), daten.get('rolle'));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Rolle geändert.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function entferneAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await entferne(db, k, person, String(daten.get('mitglied') ?? ''));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Mitglied entfernt.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function benenneUmAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await benenneUm(db, k, person, daten.get('name'));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Name gespeichert.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function verlasseAktion(kuerzel: string, _vorher: Antwort): Promise<Antwort> {
  const { db, person } = await angemeldet(`/organisation/${kuerzel}`);
  const ergebnis = await verlasse(db, person, kuerzel);
  if (!ergebnis.ok) return { meldung: ergebnis.meldung };
  redirect('/organisation');
}

export async function loeseEinAktion(token: string, _vorher: Antwort): Promise<Antwort> {
  const { db, person } = await angemeldet(`/einladung/${token}`);
  const ergebnis = await loeseEin(db, person, token);
  if (!ergebnis.ok) {
    return { meldung: ergebnis.grund === 'ungueltig' ? 'Diese Einladung gibt es nicht.' : EINLOESUNG_TEXT[ergebnis.grund] };
  }
  redirect(`/organisation/${ergebnis.kuerzel}`);
}

// ---------------------------------------------------------------------------
// E5.2 — Teams und Einwilligung
// ---------------------------------------------------------------------------

export async function legeTeamAnAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  let ziel: string;
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await legeTeamAn(db, k, person, daten.get('name'));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    ziel = `/organisation/${kuerzel}/teams/${ergebnis.kuerzel}`;
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  redirect(ziel);
}

export async function fuegeHinzuAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await fuegeHinzu(db, k, person, String(daten.get('team') ?? ''), String(daten.get('mitglied') ?? ''));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Ins Team aufgenommen.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function entferneAusTeamAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await entferneAusTeam(db, k, person, String(daten.get('teamMitglied') ?? ''));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Aus dem Team genommen.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function archiviereTeamAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const archivieren = daten.get('archivieren') === '1';
    const ergebnis = await archiviereTeam(db, k, person, String(daten.get('team') ?? ''), archivieren);
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: archivieren ? 'Team archiviert.' : 'Team wieder geöffnet.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

/** Die Person entscheidet selbst; wirkt sofort. */
export async function setzeFreigabeAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  const { db, person } = await angemeldet(`/organisation/${kuerzel}`);
  const freigabe = daten.get('freigabe') === '1';
  const ergebnis = await setzeFreigabe(db, person, String(daten.get('teamMitglied') ?? ''), freigabe);
  if (!ergebnis.ok) return { meldung: ergebnis.meldung };
  refresh();
  return {
    erfolg: freigabe
      ? 'Dein Stand ist in diesem Team jetzt namentlich sichtbar.'
      : 'Dein Stand erscheint in diesem Team jetzt nur noch in Summen.',
  };
}

// ---------------------------------------------------------------------------
// E5.3 — Lernpläne
// ---------------------------------------------------------------------------

async function planAktion(
  kuerzel: string,
  erfolg: string,
  tun: (z: Awaited<ReturnType<typeof mitKontext>>) => Promise<{ ok: true } | { ok: false; meldung: string }>,
): Promise<Antwort> {
  try {
    const zugang = await mitKontext(kuerzel);
    const ergebnis = await tun(zugang);
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function legePlanAnAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  return planAktion(kuerzel, 'Lernplan angelegt.', ({ db, k, person }) =>
    legePlanAn(db, k, person, String(daten.get('team') ?? ''), daten.get('name')),
  );
}

export async function fuegeEintragHinzuAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  const pfad = daten.get('pfad');
  const modul = daten.get('modul');
  return planAktion(kuerzel, 'Eintrag hinzugefügt.', async ({ db, k, person }) => {
    // E5.7: Ein Modulziel wird gegen den Katalog des Pfads geprüft; ohne Modul kein Abruf.
    const katalog =
      typeof modul === 'string' && modul.trim() !== '' && PFADE.some((p) => p === pfad)
        ? await ladeModulKatalog(pfad as Pfad)
        : null;
    return fuegeEintragHinzu(
      db,
      k,
      person,
      String(daten.get('plan') ?? ''),
      { pfad, ziel: daten.get('ziel'), alle: daten.get('alle'), faellig: daten.get('faellig'), modul },
      new Date(),
      katalog,
    );
  });
}

export async function entferneEintragAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  return planAktion(kuerzel, 'Eintrag entfernt.', ({ db, k, person }) =>
    entferneEintrag(db, k, person, String(daten.get('eintrag') ?? '')),
  );
}

export async function verschiebeEintragAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  return planAktion(kuerzel, 'Reihenfolge geändert.', ({ db, k, person }) =>
    verschiebeEintrag(db, k, person, String(daten.get('eintrag') ?? ''), daten.get('richtung') === 'hoch' ? 'hoch' : 'runter'),
  );
}

export async function loeschePlanAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  return planAktion(kuerzel, 'Lernplan gelöscht.', ({ db, k, person }) =>
    loeschePlan(db, k, person, String(daten.get('plan') ?? '')),
  );
}

/* E5.4 — Beitritt per Domain */

export async function fuegeDomainHinzuAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await fuegeDomainHinzu(db, k, person, daten.get('domain'));
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    refresh();
    return { erfolg: 'Domain hinzugefügt. Lege jetzt den TXT-Eintrag an und prüfe ihn dann hier.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function pruefeDomainAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await pruefeDomainEintrag(db, k, person, String(daten.get('domain') ?? ''));
    refresh();
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    return {
      erfolg: `${ergebnis.domain} ist bestätigt. Personen mit einer bestätigten Adresse dieser Domain können jetzt beitreten.`,
    };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function schalteDomainBeitrittAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const an = daten.get('an') === '1';
    await schalteDomainBeitritt(db, k, person, String(daten.get('domain') ?? ''), an);
    refresh();
    return { erfolg: an ? 'Beitritt eingeschaltet.' : 'Beitritt ausgeschaltet.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function entferneDomainAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    await entferneDomain(db, k, person, String(daten.get('domain') ?? ''));
    refresh();
    return { erfolg: 'Domain entfernt.' };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
}

export async function treteUeberDomainBeiAktion(domainId: string, _vorher: Antwort): Promise<Antwort> {
  const { db, person } = await angemeldet('/organisation');
  const ergebnis = await treteUeberDomainBei(db, person, domainId);
  if (!ergebnis.ok) {
    return {
      meldung: ergebnis.grund === 'ungueltig' ? 'Dieses Angebot gibt es nicht mehr.' : DOMAIN_BEITRITT_TEXT[ergebnis.grund],
    };
  }
  redirect(`/organisation/${ergebnis.kuerzel}`);
}

/* E7.2 — Abo */

const NICHT_FREIGESCHALTET = 'Die Online-Bestellung ist für diese Organisation noch nicht freigeschaltet.';

export async function bestelleAboAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  let ziel: string;
  try {
    const { db, person, k, konto } = await mitKontext(kuerzel);
    const konfig = abrechnungKonfigAus(process.env);
    if (!konfig || !abrechnungFuer(konfig, k.kuerzel)) return { meldung: NICHT_FREIGESCHALTET };
    const hier = `${konto.basis}/organisation/${k.kuerzel}`;
    const ergebnis = await starteBestellung(
      db,
      k,
      person,
      {
        zahlweise: daten.get('zahlweise'),
        plaetze: daten.get('plaetze'),
        firma: daten.get('firma'),
        strasse: daten.get('strasse'),
        plz: daten.get('plz'),
        ort: daten.get('ort'),
        land: daten.get('land'),
        ustId: daten.get('ustId') ?? undefined,
        alsUnternehmen: daten.get('alsUnternehmen'),
      },
      stripeDienst(konfig),
      { erfolg: `${hier}?abo=danke#org-abo`, abbruch: `${hier}?abo=abgebrochen#org-abo` },
      {
        steuersatzId: konfig.steuersatzId,
        ustPruefung: viesPruefung({ anfragendeUstId: ANBIETER.ustId, basis: konfig.viesBasis }),
      },
    );
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    ziel = ergebnis.adresse;
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  redirect(ziel);
}

export async function oeffnePortalAktion(kuerzel: string, _vorher: Antwort): Promise<Antwort> {
  let ziel: string;
  try {
    const { db, person, k, konto } = await mitKontext(kuerzel);
    const konfig = abrechnungKonfigAus(process.env);
    if (!konfig || !abrechnungFuer(konfig, k.kuerzel)) return { meldung: NICHT_FREIGESCHALTET };
    const ergebnis = await oeffnePortal(db, k, person, stripeDienst(konfig), `${konto.basis}/organisation/${k.kuerzel}#org-abo`);
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
    ziel = ergebnis.adresse;
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  redirect(ziel);
}

/* E7.5a — Angebot für Unternehmen */

function mailVersand() {
  const konfig = versandKonfigAus(process.env);
  return konfig ? scalewayVersand(konfig) : null;
}

export async function fordereAngebotAnAktion(kuerzel: string, _vorher: Antwort, daten: FormData): Promise<Antwort> {
  try {
    const { db, person, k, konto } = await mitKontext(kuerzel);
    const konfig = abrechnungKonfigAus(process.env);
    if (!konfig || !abrechnungFuer(konfig, k.kuerzel)) return { meldung: NICHT_FREIGESCHALTET };
    const ergebnis = await fordereAngebotAn(
      db,
      k,
      person,
      {
        plaetze: daten.get('plaetze'),
        firma: daten.get('firma'),
        strasse: daten.get('strasse'),
        plz: daten.get('plz'),
        ort: daten.get('ort'),
        land: daten.get('land'),
        ustId: daten.get('ustId') ?? undefined,
        bestellnummer: daten.get('bestellnummer') ?? undefined,
        nachricht: daten.get('nachricht') ?? undefined,
        alsUnternehmen: daten.get('alsUnternehmen'),
      },
      stripeDienst(konfig),
      viesPruefung({ anfragendeUstId: ANBIETER.ustId, basis: konfig.viesBasis }),
      { mail: mailVersand(), adresse: `${konto.basis}/organisation/${k.kuerzel}` },
    );
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  refresh();
  return { erfolg: 'Danke! Eure Anfrage ist bei uns. Das Angebot kommt per E-Mail, in der Regel innerhalb von zwei Werktagen.' };
}

export async function zieheAnfrageZurueckAktion(kuerzel: string, _vorher: Antwort): Promise<Antwort> {
  try {
    const { db, person, k } = await mitKontext(kuerzel);
    const ergebnis = await zieheAnfrageZurueck(db, k, person, mailVersand());
    if (!ergebnis.ok) return { meldung: ergebnis.meldung };
  } catch (fehler) {
    return alsAntwort(fehler);
  }
  refresh();
  return { erfolg: 'Die Anfrage ist zurückgezogen.' };
}
