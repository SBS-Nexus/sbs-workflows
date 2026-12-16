import { createHash, randomBytes } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import {
  brauchtZweitenFaktor,
  darf,
  darfEinladenAls,
  EINLADUNG_GUELTIG_TAGE,
  EINLADUNG_MAX_NUTZUNGEN,
  einladungsende,
  erstellerDarfNoch,
  kuerzelAus,
  platzstand,
  pruefeName,
  ROLLEN,
  ROLLEN_NAME,
  rollenwechselErlaubt,
  TESTPHASE_PLAETZE,
  urteileUeberEinloesung,
  type Einladungsende,
  type EinloesungsUrteil,
  type Person,
  type Platzstand,
  type Recht,
  type Rolle,
} from '../../domain/organisation/regeln.ts';
import {
  istGesperrt,
  SPERR_TEXT,
  testphaseAbgelaufen,
  testphaseEnde,
  vertragslage,
  type Sperrgrund,
  type Vertragslage,
} from '../../domain/abrechnung/testphase.ts';

/**
 * E5.1 — Organisationen der Plattform (docs/E5-PLAN.md).
 *
 * Jede Funktion bekommt die Datenbank und die handelnde Person. Rechte prüft
 * der Dienst selbst; die Seiten zeigen nur an. Was Plätze oder den letzten
 * Admin betrifft, läuft in einer Transaktion mit Sperre auf der
 * Organisation, damit gleichzeitige Beitritte die Plätze nicht überbuchen.
 */

export type Db = PrismaClient;
export type Tx = Parameters<Parameters<Db['$transaction']>[0]>[0];

export type FehlerCode = 'nicht-gefunden' | 'verboten' | 'zweiter-faktor' | 'ungueltig' | 'letzter-admin' | 'voll';

export class OrganisationsFehler extends Error {
  readonly code: FehlerCode;
  constructor(code: FehlerCode, meldung: string) {
    super(meldung);
    this.name = 'OrganisationsFehler';
    this.code = code;
  }
}

export type OrgKontext = {
  organisationId: string;
  name: string;
  kuerzel: string;
  rolle: Rolle;
  gesperrt: boolean;
  /** Warum die Organisation niemanden aufnimmt; null, solange sie es tut. */
  sperrgrund: Sperrgrund | null;
};

/** Systemkonto für Einträge, die nicht eine Person auslöst (Abrechnung, Testphase). */
export const ABRECHNUNG: Person = {
  sub: 'abrechnung',
  name: 'Abrechnung',
  email: null,
  emailBestaetigt: false,
  zweiFaktoren: false,
};

/**
 * Systemkonto für Einträge, die ein Ereignis des gemeinsamen Kontos auslöst.
 * Wer ein Konto gelöscht hat (die Person selbst oder der Betrieb), wertet der
 * Hub nicht aus; darum steht hier das Konto als Auslöser.
 */
export const LERNPFADE_KONTO: Person = {
  sub: 'lernpfade-konto',
  name: 'Lernpfade-Konto',
  email: null,
  emailBestaetigt: false,
  zweiFaktoren: false,
};

const langesDatum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function neuerToken(): string {
  return randomBytes(32).toString('base64url');
}

export async function protokolliere(
  db: Tx | Db,
  eintrag: {
    organisationId: string;
    person: Person;
    aktion: string;
    zielTyp: string;
    zielId?: string | null;
    satz: string;
  },
): Promise<void> {
  await db.auditEntry.create({
    data: {
      organizationId: eintrag.organisationId,
      actorSub: eintrag.person.sub,
      actorName: eintrag.person.name,
      action: eintrag.aktion,
      targetType: eintrag.zielTyp,
      targetId: eintrag.zielId ?? null,
      summary: eintrag.satz,
    },
  });
}

/** Sperrt die Organisation bis zum Ende der Transaktion (Plätze, letzter Admin). */
export async function sperre(tx: Tx, organisationId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${organisationId} FOR UPDATE`;
}

async function belegtePlaetze(db: Tx | Db, organisationId: string): Promise<number> {
  return db.membership.count({ where: { organizationId: organisationId, role: 'LEARNER' } });
}

/** Die heutige Rolle einer Person in der Organisation; `null`, wenn sie kein Mitglied ist. */
async function rolleVon(db: Tx | Db, organisationId: string, sub: string): Promise<Rolle | null> {
  const m = await db.membership.findUnique({
    where: { organizationId_sub: { organizationId: organisationId, sub } },
    select: { role: true },
  });
  return m?.role ?? null;
}

/**
 * Zieht die offenen Einladungen zurück, die diese Person erstellt hat und mit
 * `rolle` nicht mehr erstellen dürfte; `null` heißt, ihre Mitgliedschaft endet,
 * dann sind es alle. Gehört in dieselbe Transaktion wie die Änderung, unter der
 * Sperre der Organisation: `ladeEin` wartet darauf und prüft danach neu.
 * Gibt den Satz für das Prüfprotokoll zurück, leer, wenn keine offen war.
 */
async function beendeEinladungenVon(
  tx: Tx,
  organisationId: string,
  sub: string,
  rolle: Rolle | null,
  jetzt = new Date(),
): Promise<string> {
  const { count } = await tx.invitation.updateMany({
    where: {
      organizationId: organisationId,
      createdBySub: sub,
      role: { in: ROLLEN.filter((r) => !erstellerDarfNoch(rolle, r)) },
      revokedAt: null,
      expiresAt: { gt: jetzt },
      uses: { lt: tx.invitation.fields.maxUses },
    },
    data: { revokedAt: jetzt },
  });
  if (count === 0) return '';
  return count === 1
    ? ' Damit endet eine offene Einladung dieser Person.'
    : ` Damit enden ${count} offene Einladungen dieser Person.`;
}

/**
 * Nimmt die Person aus ihren Angebotsanfragen, offenen wie geschlossenen:
 * Kennung, Name und die frei geschriebene Nachricht, die ihren Namen enthalten
 * kann. Plätze, Bestellnummer und Status gehören der Organisation und bleiben.
 * Gibt den Satz für das Prüfprotokoll zurück, leer, wenn es keine Anfrage gab.
 */
async function entferneAusAnfragen(tx: Tx, organisationId: string, sub: string): Promise<string> {
  const { count } = await tx.offerRequest.updateMany({
    where: { organizationId: organisationId, requestedBySub: sub },
    data: { requestedBySub: '', requestedByName: '', message: null },
  });
  if (count === 0) return '';
  return count === 1
    ? ' Die Angaben zur Person sind aus einer Angebotsanfrage entfernt.'
    : ` Die Angaben zur Person sind aus ${count} Angebotsanfragen entfernt.`;
}

/** Wirft, wenn die Person das Recht nicht hat oder ihr der zweite Faktor fehlt. */
export function verlange(kontext: OrgKontext, person: Person, recht: Recht): void {
  if (!darf(kontext.rolle, recht)) {
    throw new OrganisationsFehler('verboten', 'Für diesen Schritt fehlt die Berechtigung in dieser Organisation.');
  }
  if (brauchtZweitenFaktor(kontext.rolle) && !person.zweiFaktoren) {
    throw new OrganisationsFehler('zweiter-faktor', 'Für Verwaltungsrechte ist ein zweiter Faktor Pflicht.');
  }
}

export async function kontext(db: Db, sub: string, kuerzel: string, jetzt = new Date()): Promise<OrgKontext | null> {
  const mitglied = await db.membership.findFirst({
    where: { sub, organization: { slug: kuerzel } },
    select: {
      role: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          trialEndsAt: true,
          subscription: { select: { id: true } },
        },
      },
    },
  });
  if (!mitglied) return null;
  const org = mitglied.organization;
  // E7.3: Die Sperre gilt exakt ab dem Ende; vermerkt wird sie beim ersten Aufruf danach.
  if (testphaseAbgelaufen(org.status, org.trialEndsAt, jetzt)) await beendeTestphase(db, org.id, jetzt);
  const gesperrt = istGesperrt(org.status, org.trialEndsAt, jetzt);
  return {
    organisationId: org.id,
    name: org.name,
    kuerzel: org.slug,
    rolle: mitglied.role,
    gesperrt,
    sperrgrund: gesperrt ? (org.subscription ? 'abo' : 'testphase') : null,
  };
}

/**
 * Vermerkt das Ende der Testphase genau einmal: Status SUSPENDED und ein
 * Eintrag im Prüfprotokoll. Mitglieder, Teams, Lernpläne und Protokoll
 * bleiben unverändert.
 */
export async function beendeTestphase(db: Db, organisationId: string, jetzt = new Date()): Promise<boolean> {
  return db.$transaction(async (tx) => {
    await sperre(tx, organisationId);
    const org = await tx.organization.findUniqueOrThrow({
      where: { id: organisationId },
      select: { status: true, trialEndsAt: true },
    });
    if (!testphaseAbgelaufen(org.status, org.trialEndsAt, jetzt)) return false;
    await tx.organization.update({ where: { id: organisationId }, data: { status: 'SUSPENDED' } });
    await protokolliere(tx, {
      organisationId,
      person: ABRECHNUNG,
      aktion: 'trial.ended',
      zielTyp: 'organization',
      zielId: organisationId,
      satz: `Die Testphase ist am ${langesDatum.format(org.trialEndsAt ?? jetzt)} beendet. Mitglieder lernen weiter; neue Einladungen und Beitritte gibt es mit einem Abo.`,
    });
    return true;
  });
}

/** Testphase, Abo oder beendet – für Hinweise auf der Seite der Organisation. */
export async function lageDerOrganisation(db: Db, k: OrgKontext, jetzt = new Date()): Promise<Vertragslage> {
  const org = await db.organization.findUniqueOrThrow({
    where: { id: k.organisationId },
    select: { status: true, trialEndsAt: true, subscription: { select: { id: true } } },
  });
  return vertragslage({ status: org.status, testphaseEndetAm: org.trialEndsAt, hatteAbo: org.subscription !== null }, jetzt);
}

export async function organisationenVon(
  db: Db,
  sub: string,
): Promise<Array<{ kuerzel: string; name: string; rolle: Rolle }>> {
  const liste = await db.membership.findMany({
    where: { sub },
    select: { role: true, organization: { select: { slug: true, name: true } } },
    orderBy: { joinedAt: 'asc' },
  });
  return liste.map((m) => ({ kuerzel: m.organization.slug, name: m.organization.name, rolle: m.role }));
}

/** Hält den Anzeigenamen aktuell, ohne das Prüfprotokoll zu berühren. */
export async function aktualisiereAnzeigename(db: Db, person: Person): Promise<void> {
  await db.membership.updateMany({
    where: { sub: person.sub, NOT: { displayName: person.name } },
    data: { displayName: person.name },
  });
  // E7.3b: Admins erreichen Vertragsmitteilungen unter ihrer aktuellen, bestätigten Adresse.
  const adresse = adminAdresse(person);
  if (adresse) {
    await db.membership.updateMany({
      where: { sub: person.sub, role: 'ADMIN', OR: [{ email: null }, { NOT: { email: adresse } }] },
      data: { email: adresse },
    });
  }
}

/** Nur bestätigte Adressen werden für Mitteilungen gespeichert. */
function adminAdresse(person: Person): string | null {
  return person.emailBestaetigt && person.email ? person.email : null;
}

export type Ergebnis<T> = ({ ok: true } & T) | { ok: false; meldung: string };

/**
 * Organisation selbst anlegen (Testphase, Entscheidung 3 in docs/E5-PLAN.md).
 * Wer anlegt, wird Admin und braucht deshalb den zweiten Faktor.
 */
export async function legeAn(
  db: Db,
  person: Person,
  eingabe: unknown,
  jetzt = new Date(),
): Promise<Ergebnis<{ kuerzel: string }>> {
  if (!person.zweiFaktoren) {
    throw new OrganisationsFehler('zweiter-faktor', 'Für Verwaltungsrechte ist ein zweiter Faktor Pflicht.');
  }
  const geprueft = pruefeName(eingabe);
  if (!geprueft.ok) return { ok: false, meldung: geprueft.grund };

  const basis = kuerzelAus(geprueft.name);
  for (let versuch = 0; versuch < 20; versuch += 1) {
    const kuerzel = versuch === 0 ? basis : `${basis.slice(0, 34)}-${randomBytes(2).toString('hex')}`;
    try {
      await db.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            slug: kuerzel,
            name: geprueft.name,
            seats: TESTPHASE_PLAETZE,
            createdBySub: person.sub,
            trialEndsAt: testphaseEnde(jetzt),
          },
        });
        await tx.membership.create({
          data: {
            organizationId: org.id,
            sub: person.sub,
            displayName: person.name,
            role: 'ADMIN',
            email: adminAdresse(person),
          },
        });
        await protokolliere(tx, {
          organisationId: org.id,
          person,
          aktion: 'organization.created',
          zielTyp: 'organization',
          zielId: org.id,
          satz: `${person.name} hat die Organisation „${geprueft.name}“ angelegt.`,
        });
      });
      return { ok: true, kuerzel };
    } catch (fehler) {
      // Kürzel schon vergeben (P2002): nächster Versuch mit Zusatz.
      if ((fehler as { code?: string }).code !== 'P2002') throw fehler;
    }
  }
  return { ok: false, meldung: 'Gerade ist kein freies Kürzel zu finden. Bitte versuche es erneut.' };
}

export type Uebersicht = {
  plaetze: Platzstand;
  mitglieder: Array<{ id: string; name: string; rolle: Rolle; seit: Date; selbst: boolean }>;
  einladungen: Array<{
    id: string;
    rolle: Rolle;
    email: string | null;
    nutzungen: number;
    maxNutzungen: number;
    gueltigBis: Date;
    team: string | null;
  }>;
};

export async function uebersicht(db: Db, k: OrgKontext, person: Person, jetzt = new Date()): Promise<Uebersicht> {
  verlange(k, person, 'mitglieder.sehen');
  const [org, mitglieder, einladungen] = await Promise.all([
    db.organization.findUniqueOrThrow({ where: { id: k.organisationId }, select: { seats: true } }),
    db.membership.findMany({
      where: { organizationId: k.organisationId },
      select: { id: true, sub: true, displayName: true, role: true, joinedAt: true },
    }),
    db.invitation.findMany({
      where: { organizationId: k.organisationId, revokedAt: null, expiresAt: { gt: jetzt } },
      select: {
        id: true,
        role: true,
        email: true,
        uses: true,
        maxUses: true,
        expiresAt: true,
        createdBySub: true,
        team: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  const reihenfolge = (r: Rolle) => ROLLEN.indexOf(r);
  const rollen = new Map(mitglieder.map((m) => [m.sub, m.role]));
  return {
    plaetze: platzstand(mitglieder.filter((m) => m.role === 'LEARNER').length, org.seats),
    mitglieder: mitglieder
      .map((m) => ({ id: m.id, name: m.displayName, rolle: m.role, seit: m.joinedAt, selbst: m.sub === person.sub }))
      .sort((a, b) => reihenfolge(a.rolle) - reihenfolge(b.rolle) || a.name.localeCompare(b.name, 'de')),
    einladungen: einladungen
      .filter((e) => e.uses < e.maxUses && erstellerDarfNoch(rollen.get(e.createdBySub) ?? null, e.role))
      .map((e) => ({
        id: e.id,
        rolle: e.role,
        email: e.email,
        nutzungen: e.uses,
        maxNutzungen: e.maxUses,
        gueltigBis: e.expiresAt,
        team: e.team?.name ?? null,
      })),
  };
}

const ADRESSE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Einladung erzeugen. Zurück kommt der Token im Klartext, genau einmal; in der
 * Datenbank liegt nur sein Hash. Mit Adresse genau einmal einlösbar, sonst bis
 * zu `maxNutzungen` Mal.
 */
export async function ladeEin(
  db: Db,
  k: OrgKontext,
  person: Person,
  eingabe: { rolle: unknown; email?: unknown; maxNutzungen?: unknown; team?: unknown },
  jetzt = new Date(),
): Promise<Ergebnis<{ token: string }>> {
  const rolle = ROLLEN.find((r) => r === eingabe.rolle);
  if (!rolle) return { ok: false, meldung: 'Bitte wähle eine Rolle.' };
  verlange(k, person, rolle === 'LEARNER' ? 'einladen.lernende' : 'einladen.leitung');
  if (!darfEinladenAls(k.rolle, rolle)) {
    throw new OrganisationsFehler('verboten', 'Mit dieser Rolle darfst du nicht einladen.');
  }
  if (k.gesperrt) return { ok: false, meldung: SPERR_TEXT[k.sperrgrund ?? 'testphase'] };

  const email = typeof eingabe.email === 'string' ? eingabe.email.trim().toLowerCase() : '';
  if (email && !ADRESSE.test(email)) return { ok: false, meldung: 'Diese E-Mail-Adresse sieht nicht vollständig aus.' };
  const gewuenscht = Number(eingabe.maxNutzungen ?? 1);
  if (!email && (!Number.isInteger(gewuenscht) || gewuenscht < 1 || gewuenscht > EINLADUNG_MAX_NUTZUNGEN)) {
    return { ok: false, meldung: `Ein Link gilt für 1 bis ${EINLADUNG_MAX_NUTZUNGEN} Personen.` };
  }
  const maxNutzungen = email ? 1 : gewuenscht;

  // E5.2: optional direkt in ein offenes Team dieser Organisation.
  let team: { id: string; name: string } | null = null;
  if (typeof eingabe.team === 'string' && eingabe.team) {
    team = await db.team.findFirst({
      where: { id: eingabe.team, organizationId: k.organisationId, archivedAt: null },
      select: { id: true, name: true },
    });
    if (!team) return { ok: false, meldung: 'Dieses Team gibt es nicht oder es ist archiviert.' };
  }

  const token = neuerToken();
  await db.$transaction(async (tx) => {
    // Unter der Sperre neu prüfen: Wurde die Person gerade entfernt oder
    // herabgestuft, sind ihre Einladungen schon beendet; diese käme danach.
    await sperre(tx, k.organisationId);
    if (!erstellerDarfNoch(await rolleVon(tx, k.organisationId, person.sub), rolle)) {
      throw new OrganisationsFehler('verboten', 'Mit dieser Rolle darfst du nicht einladen.');
    }
    const einladung = await tx.invitation.create({
      data: {
        organizationId: k.organisationId,
        role: rolle,
        tokenHash: hashToken(token),
        email: email || null,
        maxUses: maxNutzungen,
        expiresAt: new Date(jetzt.getTime() + EINLADUNG_GUELTIG_TAGE * 24 * 60 * 60 * 1000),
        createdBySub: person.sub,
        teamId: team?.id ?? null,
      },
    });
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'invitation.created',
      zielTyp: 'invitation',
      zielId: einladung.id,
      satz:
        (email
          ? `${person.name} hat ${email} als ${ROLLEN_NAME[rolle]} eingeladen`
          : `${person.name} hat einen Einladungslink für bis zu ${maxNutzungen} ${maxNutzungen === 1 ? 'Person' : 'Personen'} als ${ROLLEN_NAME[rolle]} erstellt`) +
        (team ? ` (Team „${team.name}“).` : '.'),
    });
  });
  return { ok: true, token };
}

export async function widerrufe(db: Db, k: OrgKontext, person: Person, einladungId: string): Promise<void> {
  const einladung = await db.invitation.findFirst({
    where: { id: einladungId, organizationId: k.organisationId, revokedAt: null },
    select: { id: true, role: true },
  });
  if (!einladung) throw new OrganisationsFehler('nicht-gefunden', 'Diese Einladung gibt es nicht (mehr).');
  verlange(k, person, einladung.role === 'LEARNER' ? 'einladen.lernende' : 'einladen.leitung');
  await db.invitation.update({ where: { id: einladung.id }, data: { revokedAt: new Date() } });
  await protokolliere(db, {
    organisationId: k.organisationId,
    person,
    aktion: 'invitation.revoked',
    zielTyp: 'invitation',
    zielId: einladung.id,
    satz: `${person.name} hat eine Einladung als ${ROLLEN_NAME[einladung.role]} zurückgezogen.`,
  });
}

/**
 * Was die Einladungsseite vor dem Annehmen zeigt. `null` = unbekannter Token,
 * auch nach dem Löschen (`einladungsfrist.ts`). `ende` sagt, warum eine
 * erledigte Einladung nicht mehr gilt; `gebunden` stimmt nur für offene.
 */
export async function einladungVorschau(
  db: Db,
  token: string,
  jetzt = new Date(),
): Promise<{
  organisation: string;
  rolle: Rolle;
  gebunden: boolean;
  team: string | null;
  ende: Einladungsende | null;
} | null> {
  if (!token || token.length > 200) return null;
  const e = await db.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      role: true,
      email: true,
      uses: true,
      maxUses: true,
      expiresAt: true,
      revokedAt: true,
      createdBySub: true,
      organization: { select: { id: true, name: true } },
      team: { select: { name: true, archivedAt: true } },
    },
  });
  if (!e) return null;
  const gedeckt = erstellerDarfNoch(await rolleVon(db, e.organization.id, e.createdBySub), e.role);
  return {
    organisation: e.organization.name,
    rolle: e.role,
    gebunden: e.email !== null,
    team: e.team && !e.team.archivedAt ? e.team.name : null,
    ende: einladungsende(
      { widerrufen: e.revokedAt !== null || !gedeckt, gueltigBis: e.expiresAt, nutzungen: e.uses, maxNutzungen: e.maxUses },
      jetzt,
    ),
  };
}

export type Einloesung = { ok: true; kuerzel: string } | { ok: false; grund: 'ungueltig' | Exclude<EinloesungsUrteil, { ok: true }>['grund'] };

export async function loeseEin(db: Db, person: Person, token: string, jetzt = new Date()): Promise<Einloesung> {
  if (!token || token.length > 200) return { ok: false, grund: 'ungueltig' };
  const tokenHash = hashToken(token);
  return db.$transaction(async (tx) => {
    const vorab = await tx.invitation.findUnique({ where: { tokenHash }, select: { organizationId: true } });
    if (!vorab) return { ok: false, grund: 'ungueltig' } as const;
    await sperre(tx, vorab.organizationId);

    const e = await tx.invitation.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        role: true,
        email: true,
        uses: true,
        maxUses: true,
        expiresAt: true,
        revokedAt: true,
        createdBySub: true,
        organization: { select: { id: true, slug: true, name: true, seats: true, status: true, trialEndsAt: true } },
        team: { select: { id: true, organizationId: true, archivedAt: true } },
      },
    });
    // Während des Wartens auf die Sperre kann der stündliche Lauf eine alte Einladung gelöscht haben.
    if (!e) return { ok: false, grund: 'ungueltig' } as const;
    const [rolleDesErstellers, schonMitglied, belegt] = await Promise.all([
      rolleVon(tx, e.organization.id, e.createdBySub),
      tx.membership.findUnique({
        where: { organizationId_sub: { organizationId: e.organization.id, sub: person.sub } },
        select: { id: true },
      }),
      belegtePlaetze(tx, e.organization.id),
    ]);
    const urteil = urteileUeberEinloesung(
      {
        rolle: e.role,
        email: e.email,
        maxNutzungen: e.maxUses,
        nutzungen: e.uses,
        gueltigBis: e.expiresAt,
        // Beide Wege: `revokedAt` steht, sobald die Person geht; die Rolle zählt auch ohne diesen Vermerk.
        widerrufen: e.revokedAt !== null || !erstellerDarfNoch(rolleDesErstellers, e.role),
        organisationGesperrt: istGesperrt(e.organization.status, e.organization.trialEndsAt, jetzt),
        schonMitglied: schonMitglied !== null,
        plaetze: platzstand(belegt, e.organization.seats),
      },
      person,
      jetzt,
    );
    if (!urteil.ok) return urteil;

    const neu = await tx.membership.create({
      data: {
        organizationId: e.organization.id,
        sub: person.sub,
        displayName: person.name,
        role: e.role,
        email: e.role === 'ADMIN' ? adminAdresse(person) : null,
      },
    });
    // E5.2: direkt ins Team der Einladung, solange es offen ist und zur Organisation gehört.
    if (e.team && !e.team.archivedAt && e.team.organizationId === e.organization.id) {
      await tx.teamMembership.create({ data: { teamId: e.team.id, membershipId: neu.id } });
    }
    await tx.invitation.update({ where: { id: e.id }, data: { uses: { increment: 1 } } });
    await protokolliere(tx, {
      organisationId: e.organization.id,
      person,
      aktion: 'invitation.accepted',
      zielTyp: 'invitation',
      zielId: e.id,
      satz: `${person.name} ist als ${ROLLEN_NAME[e.role]} beigetreten.`,
    });
    return { ok: true, kuerzel: e.organization.slug } as const;
  });
}

export async function aendereRolle(
  db: Db,
  k: OrgKontext,
  person: Person,
  mitgliedId: string,
  eingabe: unknown,
): Promise<Ergebnis<object>> {
  verlange(k, person, 'mitglieder.verwalten');
  const neu = ROLLEN.find((r) => r === eingabe);
  if (!neu) return { ok: false, meldung: 'Bitte wähle eine Rolle.' };
  return db.$transaction(async (tx) => {
    await sperre(tx, k.organisationId);
    const m = await tx.membership.findFirst({
      where: { id: mitgliedId, organizationId: k.organisationId },
      select: { id: true, role: true, displayName: true, sub: true },
    });
    if (!m) return { ok: false, meldung: 'Dieses Mitglied gibt es nicht (mehr).' } as const;
    if (m.role === neu) return { ok: true } as const;
    const admins = await tx.membership.count({ where: { organizationId: k.organisationId, role: 'ADMIN' } });
    if (!rollenwechselErlaubt(m.role, neu, admins)) {
      return { ok: false, meldung: 'Eine Organisation braucht immer mindestens einen Admin.' } as const;
    }
    if (neu === 'LEARNER') {
      const org = await tx.organization.findUniqueOrThrow({ where: { id: k.organisationId }, select: { seats: true } });
      if (platzstand(await belegtePlaetze(tx, k.organisationId), org.seats).frei <= 0) {
        return { ok: false, meldung: 'Alle Plätze für Lernende sind belegt.' } as const;
      }
    }
    // Die Adresse gehört nur zur Admin-Rolle (Vertragsmitteilungen); ohne sie wird sie gelöscht.
    await tx.membership.update({ where: { id: m.id }, data: { role: neu, ...(neu === 'ADMIN' ? {} : { email: null }) } });
    const einladungen = await beendeEinladungenVon(tx, k.organisationId, m.sub, neu);
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'membership.role-changed',
      zielTyp: 'membership',
      zielId: m.id,
      satz: `${person.name} hat ${m.displayName} von ${ROLLEN_NAME[m.role]} zu ${ROLLEN_NAME[neu]} gemacht.${einladungen}`,
    });
    return { ok: true } as const;
  });
}

export async function entferne(db: Db, k: OrgKontext, person: Person, mitgliedId: string): Promise<Ergebnis<object>> {
  verlange(k, person, 'mitglieder.verwalten');
  return db.$transaction(async (tx) => {
    await sperre(tx, k.organisationId);
    const m = await tx.membership.findFirst({
      where: { id: mitgliedId, organizationId: k.organisationId },
      select: { id: true, role: true, displayName: true, sub: true },
    });
    if (!m) return { ok: false, meldung: 'Dieses Mitglied gibt es nicht (mehr).' } as const;
    if (m.role === 'ADMIN') {
      const admins = await tx.membership.count({ where: { organizationId: k.organisationId, role: 'ADMIN' } });
      if (admins <= 1) return { ok: false, meldung: 'Eine Organisation braucht immer mindestens einen Admin.' } as const;
    }
    await tx.membership.delete({ where: { id: m.id } });
    const einladungen = await beendeEinladungenVon(tx, k.organisationId, m.sub, null);
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'membership.removed',
      zielTyp: 'membership',
      zielId: m.id,
      satz:
        (m.sub === person.sub
          ? `${person.name} hat die Organisation verlassen.`
          : `${person.name} hat ${m.displayName} aus der Organisation entfernt.`) + einladungen,
    });
    return { ok: true } as const;
  });
}

/** Selbst austreten. Der Lernstand bleibt bei der Person; nur die Mitgliedschaft endet. */
export async function verlasse(db: Db, person: Person, kuerzel: string): Promise<Ergebnis<object>> {
  const k = await kontext(db, person.sub, kuerzel);
  if (!k) return { ok: false, meldung: 'Du bist nicht Mitglied dieser Organisation.' };
  return db.$transaction(async (tx) => {
    await sperre(tx, k.organisationId);
    const m = await tx.membership.findUniqueOrThrow({
      where: { organizationId_sub: { organizationId: k.organisationId, sub: person.sub } },
      select: { id: true, role: true },
    });
    if (m.role === 'ADMIN') {
      const admins = await tx.membership.count({ where: { organizationId: k.organisationId, role: 'ADMIN' } });
      if (admins <= 1) {
        return {
          ok: false,
          meldung: 'Du bist der einzige Admin. Ernenne zuerst eine andere Person zum Admin.',
        } as const;
      }
    }
    await tx.membership.delete({ where: { id: m.id } });
    const einladungen = await beendeEinladungenVon(tx, k.organisationId, person.sub, null);
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'membership.left',
      zielTyp: 'membership',
      zielId: m.id,
      satz: `${person.name} hat die Organisation verlassen.${einladungen}`,
    });
    return { ok: true } as const;
  });
}

export type BeendeteMitgliedschaften = {
  /** So viele Mitgliedschaften sind beendet. */
  beendet: number;
  /** Organisationen, die seitdem keinen Admin mehr haben. */
  ohneAdmin: string[];
  /** Was je Organisation schiefging; dort ist nichts geändert. */
  fehler: unknown[];
};

/**
 * Das Konto der Person ist gelöscht: alle ihre Mitgliedschaften enden, und mit
 * ihnen Anzeigename, Admin-Adresse, Teamzugehörigkeiten und Einwilligungen
 * (Fremdschlüssel mit CASCADE), dazu ihre offenen Einladungen und ihr Name in
 * Angebotsanfragen, auch dort, wo sie kein Mitglied mehr ist. Nur für das
 * signierte Ereignis des gemeinsamen Kontos (`../konto/konto-ereignis.ts`) und
 * für den Abgleich, der verpasste Ereignisse nachholt
 * (`../konto/konto-abgleich.ts`).
 *
 * Anders als beim Austreten hält die letzte Admin-Person das nicht auf: Das
 * Konto gibt es schon nicht mehr, niemand könnte sich damit noch anmelden. Die
 * Organisation bleibt dann ohne Admin bestehen. Niemand rückt von selbst nach,
 * denn Admins sehen das Prüfprotokoll und entscheiden über Abo und Mitglieder;
 * das vergibt der Betrieb auf Anfrage (docs/betrieb/RUNBOOKS.md, R6).
 *
 * Der Eintrag im Prüfprotokoll nennt Rolle und Kennung der Mitgliedschaft, nicht
 * den Namen: Sonst stünde er nach der Löschung noch einmal 365 Tage neu da.
 *
 * Je Organisation eine Transaktion mit Sperre. ZITADEL wiederholt das Ereignis
 * nicht; scheitert eine Organisation, enden die übrigen trotzdem, und der
 * nächste Abgleich versucht sie erneut. Ein zweiter Aufruf findet nichts mehr
 * und schreibt nichts.
 */
export async function beendeMitgliedschaften(db: Db, sub: string): Promise<BeendeteMitgliedschaften> {
  const ergebnis: BeendeteMitgliedschaften = { beendet: 0, ohneAdmin: [], fehler: [] };
  const [mitglied, angefragt] = await Promise.all([
    db.membership.findMany({ where: { sub }, select: { organizationId: true } }),
    db.offerRequest.findMany({
      where: { requestedBySub: sub },
      distinct: ['organizationId'],
      select: { organizationId: true },
    }),
  ]);
  const betroffen = new Set([...mitglied, ...angefragt].map((z) => z.organizationId));
  for (const organisationId of betroffen) {
    try {
      const ende = await db.$transaction(async (tx) => {
        await sperre(tx, organisationId);
        // Erst unter der Sperre lesen: Inzwischen kann jemand die Person entfernt haben.
        const m = await tx.membership.findUnique({
          where: { organizationId_sub: { organizationId: organisationId, sub } },
          select: { id: true, role: true },
        });
        const anfragen = await entferneAusAnfragen(tx, organisationId, sub);
        if (!m) {
          if (anfragen) {
            await protokolliere(tx, {
              organisationId,
              person: LERNPFADE_KONTO,
              aktion: 'billing.offer_person_removed',
              zielTyp: 'organization',
              zielId: organisationId,
              satz: `Das Lernpfade-Konto eines früheren Mitglieds wurde gelöscht.${anfragen}`,
            });
          }
          return null;
        }
        await tx.membership.delete({ where: { id: m.id } });
        const einladungen = await beendeEinladungenVon(tx, organisationId, sub, null);
        const ohneAdmin =
          m.role === 'ADMIN' &&
          (await tx.membership.count({ where: { organizationId: organisationId, role: 'ADMIN' } })) === 0;
        await protokolliere(tx, {
          organisationId,
          person: LERNPFADE_KONTO,
          aktion: 'membership.account-deleted',
          zielTyp: 'membership',
          zielId: m.id,
          satz:
            `Das Lernpfade-Konto eines Mitglieds (${ROLLEN_NAME[m.role]}) wurde gelöscht. Die Mitgliedschaft ist beendet.${einladungen}${anfragen}` +
            (ohneAdmin ? ' Die Organisation hat seitdem keinen Admin.' : ''),
        });
        return { ohneAdmin };
      });
      if (!ende) continue;
      ergebnis.beendet += 1;
      if (ende.ohneAdmin) ergebnis.ohneAdmin.push(organisationId);
    } catch (fehler) {
      ergebnis.fehler.push(fehler);
    }
  }
  return ergebnis;
}

export async function benenneUm(db: Db, k: OrgKontext, person: Person, eingabe: unknown): Promise<Ergebnis<object>> {
  verlange(k, person, 'organisation.umbenennen');
  const geprueft = pruefeName(eingabe);
  if (!geprueft.ok) return { ok: false, meldung: geprueft.grund };
  if (geprueft.name === k.name) return { ok: true };
  // Name und Protokolleintrag gemeinsam oder gar nicht (E07b, ENT-B06).
  await db.$transaction(async (tx) => {
    await tx.organization.update({ where: { id: k.organisationId }, data: { name: geprueft.name } });
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'organization.renamed',
      zielTyp: 'organization',
      zielId: k.organisationId,
      satz: `${person.name} hat die Organisation von „${k.name}“ in „${geprueft.name}“ umbenannt.`,
    });
  });
  return { ok: true };
}

export async function protokoll(
  db: Db,
  k: OrgKontext,
  person: Person,
): Promise<Array<{ wann: Date; wer: string; satz: string }>> {
  verlange(k, person, 'protokoll.lesen');
  const eintraege = await db.auditEntry.findMany({
    where: { organizationId: k.organisationId },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { createdAt: true, actorName: true, summary: true },
  });
  return eintraege.map((e) => ({ wann: e.createdAt, wer: e.actorName, satz: e.summary }));
}
