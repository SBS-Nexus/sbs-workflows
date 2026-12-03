import { randomBytes } from 'node:crypto';
import {
  domainAusAdresse,
  DOMAINS_MAX,
  pruefeDomain,
  txtName,
  txtPasst,
  txtWert,
  urteileUeberDomainBeitritt,
  type DomainBeitrittsUrteil,
} from '../../domain/organisation/domain.ts';
import { platzstand, ROLLEN_NAME, type Person } from '../../domain/organisation/regeln.ts';
import { istGesperrt, SPERR_TEXT } from '../../domain/abrechnung/testphase.ts';
import { ANBIETER } from '../../lib/rechtliches.ts';
import {
  OrganisationsFehler,
  protokolliere,
  sperre,
  verlange,
  type Db,
  type Ergebnis,
  type OrgKontext,
  type Tx,
} from './dienst.ts';
import { DnsFehler, txtEintraege } from './dns.ts';

/**
 * E5.4 — Beitritt per Domain (docs/E5-PLAN.md). Admins bestätigen eine Domain
 * über einen TXT-Eintrag; danach treten Personen mit einer bestätigten Adresse
 * dieser Domain selbst bei, als Lernende und nur auf freie Plätze. Jeder
 * Schritt steht im Prüfprotokoll.
 */

export type DomainEintrag = {
  id: string;
  domain: string;
  bestaetigtAm: Date | null;
  beitrittAn: boolean;
  zuletztGeprueft: Date | null;
  txtName: string;
  txtWert: string;
};

/** Liefert die TXT-Werte eines Namens; in Tests und der Strecke austauschbar. */
export type TxtAbfrage = (name: string) => Promise<string[]>;

const standardAbfrage: TxtAbfrage = (name) => txtEintraege(name, { adresse: process.env.DOMAIN_DOH_URL });

function istEindeutigkeitsFehler(fehler: unknown): boolean {
  return (fehler as { code?: string }).code === 'P2002';
}

async function eigeneDomain(db: Db | Tx, k: OrgKontext, domainId: string) {
  const d = await db.organizationDomain.findFirst({
    where: { id: domainId, organizationId: k.organisationId },
    select: { id: true, domain: true, token: true, verifiedAt: true, joinEnabled: true },
  });
  if (!d) throw new OrganisationsFehler('nicht-gefunden', 'Diese Domain steht nicht (mehr) in der Liste.');
  return d;
}

export async function domainsVon(db: Db, k: OrgKontext, person: Person): Promise<DomainEintrag[]> {
  verlange(k, person, 'domains.verwalten');
  const liste = await db.organizationDomain.findMany({
    where: { organizationId: k.organisationId },
    orderBy: [{ verifiedAt: { sort: 'desc', nulls: 'last' } }, { domain: 'asc' }],
  });
  return liste.map((d) => ({
    id: d.id,
    domain: d.domain,
    bestaetigtAm: d.verifiedAt,
    beitrittAn: d.joinEnabled,
    zuletztGeprueft: d.lastCheckedAt,
    txtName: txtName(d.domain),
    txtWert: txtWert(d.token),
  }));
}

export async function fuegeDomainHinzu(
  db: Db,
  k: OrgKontext,
  person: Person,
  eingabe: unknown,
): Promise<Ergebnis<{ id: string }>> {
  verlange(k, person, 'domains.verwalten');
  if (k.gesperrt) return { ok: false, meldung: SPERR_TEXT[k.sperrgrund ?? 'testphase'] };
  const geprueft = pruefeDomain(eingabe);
  if (!geprueft.ok) return { ok: false, meldung: geprueft.grund };
  const anzahl = await db.organizationDomain.count({ where: { organizationId: k.organisationId } });
  if (anzahl >= DOMAINS_MAX) return { ok: false, meldung: `Eine Organisation kann höchstens ${DOMAINS_MAX} Domains führen.` };
  try {
    const neu = await db.organizationDomain.create({
      data: {
        organizationId: k.organisationId,
        domain: geprueft.domain,
        token: randomBytes(18).toString('base64url'),
        createdBySub: person.sub,
      },
    });
    await protokolliere(db, {
      organisationId: k.organisationId,
      person,
      aktion: 'domain.added',
      zielTyp: 'domain',
      zielId: neu.id,
      satz: `${person.name} hat die Domain ${geprueft.domain} hinzugefügt (noch nicht bestätigt).`,
    });
    return { ok: true, id: neu.id };
  } catch (fehler) {
    if (istEindeutigkeitsFehler(fehler)) return { ok: false, meldung: 'Diese Domain steht schon in der Liste.' };
    throw fehler;
  }
}

/**
 * Sieht im DNS nach, ob der TXT-Eintrag steht, und bestätigt die Domain dann.
 * Ist sie schon für eine andere Organisation bestätigt, verhindert das der
 * Teilindex in der Datenbank; die Meldung nennt diese Organisation nicht.
 */
export async function pruefeDomainEintrag(
  db: Db,
  k: OrgKontext,
  person: Person,
  domainId: string,
  abfrage: TxtAbfrage = standardAbfrage,
  jetzt = new Date(),
): Promise<Ergebnis<{ domain: string }>> {
  verlange(k, person, 'domains.verwalten');
  const d = await eigeneDomain(db, k, domainId);
  if (d.verifiedAt) return { ok: true, domain: d.domain };

  let werte: string[];
  try {
    werte = await abfrage(txtName(d.domain));
  } catch (fehler) {
    if (fehler instanceof DnsFehler) {
      return { ok: false, meldung: 'Der DNS-Dienst hat gerade nicht geantwortet. Bitte versuche es in einer Minute erneut.' };
    }
    throw fehler;
  }
  await db.organizationDomain.update({ where: { id: d.id }, data: { lastCheckedAt: jetzt } });
  if (!txtPasst(werte, d.token)) {
    return {
      ok: false,
      meldung:
        werte.length === 0
          ? `Unter ${txtName(d.domain)} ist noch kein TXT-Eintrag zu finden. Änderungen im DNS brauchen oft einige Minuten, manchmal bis zu einer Stunde.`
          : `Unter ${txtName(d.domain)} steht ein TXT-Eintrag, aber nicht der erwartete Wert. Vergleiche ihn Zeichen für Zeichen.`,
    };
  }
  try {
    await db.$transaction(async (tx) => {
      await tx.organizationDomain.update({ where: { id: d.id }, data: { verifiedAt: jetzt } });
      await protokolliere(tx, {
        organisationId: k.organisationId,
        person,
        aktion: 'domain.verified',
        zielTyp: 'domain',
        zielId: d.id,
        satz: `${person.name} hat die Domain ${d.domain} über DNS bestätigt.`,
      });
    });
  } catch (fehler) {
    if (istEindeutigkeitsFehler(fehler)) {
      return {
        ok: false,
        meldung: `Die Domain ${d.domain} ist bereits für eine andere Organisation bestätigt. Gehört sie euch, schreib uns an ${ANBIETER.email}.`,
      };
    }
    throw fehler;
  }
  return { ok: true, domain: d.domain };
}

export async function schalteDomainBeitritt(
  db: Db,
  k: OrgKontext,
  person: Person,
  domainId: string,
  an: boolean,
): Promise<void> {
  verlange(k, person, 'domains.verwalten');
  const d = await eigeneDomain(db, k, domainId);
  if (d.joinEnabled === an) return;
  await db.organizationDomain.update({ where: { id: d.id }, data: { joinEnabled: an } });
  await protokolliere(db, {
    organisationId: k.organisationId,
    person,
    aktion: an ? 'domain.join_enabled' : 'domain.join_disabled',
    zielTyp: 'domain',
    zielId: d.id,
    satz: an
      ? `${person.name} hat den Beitritt über ${d.domain} eingeschaltet.`
      : `${person.name} hat den Beitritt über ${d.domain} ausgeschaltet.`,
  });
}

/** Entfernt die Domain. Wer schon beigetreten ist, bleibt Mitglied. */
export async function entferneDomain(db: Db, k: OrgKontext, person: Person, domainId: string): Promise<void> {
  verlange(k, person, 'domains.verwalten');
  const d = await eigeneDomain(db, k, domainId);
  await db.organizationDomain.delete({ where: { id: d.id } });
  await protokolliere(db, {
    organisationId: k.organisationId,
    person,
    aktion: 'domain.removed',
    zielTyp: 'domain',
    zielId: d.id,
    satz: `${person.name} hat die Domain ${d.domain} entfernt.`,
  });
}

export type DomainAngebot = {
  domainId: string;
  domain: string;
  organisation: string;
  freiePlaetze: number;
};

/**
 * Organisationen, denen die Person über die Domain ihrer Adresse beitreten
 * könnte. Auch bei unbestätigter Adresse, damit die Seite sagen kann, was
 * fehlt; beitreten kann sie erst mit bestätigter Adresse.
 */
export async function domainAngebote(db: Db, person: Person, jetzt = new Date()): Promise<DomainAngebot[]> {
  const domain = domainAusAdresse(person.email);
  if (!domain) return [];
  const treffer = await db.organizationDomain.findMany({
    where: {
      domain,
      verifiedAt: { not: null },
      joinEnabled: true,
      organization: {
        // E7.3: weder gesperrt noch mit abgelaufener Testphase.
        NOT: [{ status: 'SUSPENDED' }, { status: 'TRIAL', trialEndsAt: { lte: jetzt } }],
        memberships: { none: { sub: person.sub } },
      },
    },
    select: { id: true, domain: true, organization: { select: { id: true, name: true, seats: true } } },
  });
  return Promise.all(
    treffer.map(async (t) => {
      const belegt = await db.membership.count({ where: { organizationId: t.organization.id, role: 'LEARNER' } });
      return {
        domainId: t.id,
        domain: t.domain,
        organisation: t.organization.name,
        freiePlaetze: platzstand(belegt, t.organization.seats).frei,
      };
    }),
  );
}

export type DomainBeitritt = { ok: true; kuerzel: string } | { ok: false; grund: 'ungueltig' | Exclude<DomainBeitrittsUrteil, { ok: true }>['grund'] };

/** Beitritt über die Domain, mit Sperre auf der Organisation wie beim Einlösen einer Einladung. */
export async function treteUeberDomainBei(
  db: Db,
  person: Person,
  domainId: string,
  jetzt = new Date(),
): Promise<DomainBeitritt> {
  if (!domainId || domainId.length > 64) return { ok: false, grund: 'ungueltig' };
  return db.$transaction(async (tx) => {
    const vorab = await tx.organizationDomain.findUnique({ where: { id: domainId }, select: { organizationId: true } });
    if (!vorab) return { ok: false, grund: 'ungueltig' } as const;
    await sperre(tx, vorab.organizationId);
    const d = await tx.organizationDomain.findUnique({
      where: { id: domainId },
      select: {
        id: true,
        domain: true,
        verifiedAt: true,
        joinEnabled: true,
        organization: { select: { id: true, slug: true, seats: true, status: true, trialEndsAt: true } },
      },
    });
    if (!d) return { ok: false, grund: 'ungueltig' } as const;
    const [schonMitglied, belegt] = await Promise.all([
      tx.membership.findUnique({
        where: { organizationId_sub: { organizationId: d.organization.id, sub: person.sub } },
        select: { id: true },
      }),
      tx.membership.count({ where: { organizationId: d.organization.id, role: 'LEARNER' } }),
    ]);
    const urteil = urteileUeberDomainBeitritt(
      {
        offen: d.verifiedAt !== null && d.joinEnabled,
        domain: d.domain,
        organisationGesperrt: istGesperrt(d.organization.status, d.organization.trialEndsAt, jetzt),
        schonMitglied: schonMitglied !== null,
        freiePlaetze: platzstand(belegt, d.organization.seats).frei,
      },
      person,
    );
    if (!urteil.ok) return urteil;
    await tx.membership.create({
      data: { organizationId: d.organization.id, sub: person.sub, displayName: person.name, role: 'LEARNER' },
    });
    await protokolliere(tx, {
      organisationId: d.organization.id,
      person,
      aktion: 'member.joined_by_domain',
      zielTyp: 'domain',
      zielId: d.id,
      satz: `${person.name} ist über die Domain ${d.domain} als ${ROLLEN_NAME.LEARNER} beigetreten.`,
    });
    return { ok: true, kuerzel: d.organization.slug } as const;
  });
}
