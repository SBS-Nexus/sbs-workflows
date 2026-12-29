import { anfrageZeilen, pruefeAngebotsanfrage, type AnfrageEingabe } from '../../domain/abrechnung/angebot.ts';
import { ANBIETER } from '../../lib/rechtliches.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { protokolliere, verlange, type Db, type Ergebnis, type OrgKontext } from '../organisation/dienst.ts';
import type { MailVersand } from '../mail/versand.ts';
import { pruefeUmsatzsteuer } from './steuerpruefung.ts';
import type { UstPruefung } from './vies.ts';
import type { Zahlungsdienst } from './zahlungsdienst.ts';

/**
 * E7.5a — Angebot für Unternehmen anfragen (docs/E7-PLAN.md, Abschnitt 12).
 *
 * Die Anfrage legt den Kunden bei Stripe mit Rechnungsdaten, Steuerfall und
 * Bestellnummer an und meldet sie SBS Deutschland per Mail. Das Angebot
 * selbst entsteht bei Stripe (Preis je Platz, Jahresvertrag, Rechnung mit
 * Zahlungsziel 30 Tage). Wird es angenommen, kommt das Abo per Webhook wie
 * beim Team-Abo; `abos.ts` schließt die Anfrage dann.
 */

const datum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });
const LAUFEND = new Set(['active', 'trialing', 'past_due', 'incomplete']);

export type OffeneAnfrage = {
  plaetze: number;
  angefragtAm: Date;
  bestellnummer: string | null;
  /** Wer angefragt hat; `null`, wenn es das Konto nicht mehr gibt. */
  von: string | null;
} | null;

export async function offeneAnfrage(db: Db, k: OrgKontext, person: Person): Promise<OffeneAnfrage> {
  verlange(k, person, 'abrechnung.verwalten');
  const a = await db.offerRequest.findFirst({ where: { organizationId: k.organisationId, status: 'open' } });
  return a ? { plaetze: a.seats, angefragtAm: a.createdAt, bestellnummer: a.poNumber, von: a.requestedByName || null } : null;
}

const html = (wert: string): string =>
  wert.replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]!);

export async function fordereAngebotAn(
  db: Db,
  k: OrgKontext,
  person: Person,
  eingabe: AnfrageEingabe,
  dienst: Zahlungsdienst,
  ustPruefung: UstPruefung,
  umgebung: { mail: MailVersand | null; adresse: string },
): Promise<Ergebnis<object>> {
  verlange(k, person, 'abrechnung.verwalten');
  const [org, belegt, abo, offen] = await Promise.all([
    db.organization.findUniqueOrThrow({ where: { id: k.organisationId }, select: { stripeCustomerId: true } }),
    db.membership.count({ where: { organizationId: k.organisationId, role: 'LEARNER' } }),
    db.billingSubscription.findUnique({ where: { organizationId: k.organisationId }, select: { status: true } }),
    db.offerRequest.findFirst({ where: { organizationId: k.organisationId, status: 'open' }, select: { createdAt: true } }),
  ]);
  if (abo && LAUFEND.has(abo.status)) {
    return { ok: false, meldung: 'Es gibt schon ein Abo. Für mehr Plätze oder einen Wechsel schreibt uns bitte.' };
  }
  if (offen) {
    return {
      ok: false,
      meldung: `Eure Anfrage vom ${datum.format(offen.createdAt)} liegt uns vor. Zieht sie zurück, um sie zu ändern.`,
    };
  }
  const geprueft = pruefeAngebotsanfrage(eingabe, belegt, ANBIETER.email);
  if (!geprueft.ok) return { ok: false, meldung: geprueft.grund };
  const { anfrage } = geprueft;

  const steuerOk = await pruefeUmsatzsteuer(db, k, person, anfrage.rechnung, ustPruefung);
  if (!steuerOk.ok) return steuerOk;

  // Erst den Platz der offenen Anfrage belegen, dann den Kunden bei Stripe ändern:
  // Fragen zwei Admins zugleich an, scheitert die zweite am Teilindex, bevor
  // sie Anschrift, Steuerfall oder Bestellnummer bei Stripe überschreibt.
  let anfrageId: string;
  try {
    anfrageId = (
      await db.offerRequest.create({
        data: {
          organizationId: k.organisationId,
          seats: anfrage.plaetze,
          poNumber: anfrage.bestellnummer,
          message: anfrage.nachricht,
          requestedBySub: person.sub,
          requestedByName: person.name,
        },
        select: { id: true },
      })
    ).id;
  } catch (fehler) {
    if ((fehler as { code?: string }).code === 'P2002') {
      return { ok: false, meldung: 'Eure Anfrage liegt uns schon vor.' };
    }
    throw fehler;
  }

  let kundeId: string;
  try {
    kundeId = await dienst.kunde({
      kundeId: org.stripeCustomerId,
      rechnung: anfrage.rechnung,
      email: person.email,
      organisationId: k.organisationId,
      bestellnummer: anfrage.bestellnummer,
    });
  } catch (fehler) {
    // Stripe nicht erreichbar: Die Anfrage gilt als nicht gestellt.
    await db.offerRequest.delete({ where: { id: anfrageId } });
    throw fehler;
  }

  await db.$transaction(async (tx) => {
    if (kundeId !== org.stripeCustomerId) {
      await tx.organization.update({ where: { id: k.organisationId }, data: { stripeCustomerId: kundeId } });
    }
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'billing.offer_requested',
      zielTyp: 'organization',
      zielId: k.organisationId,
      satz: `${person.name} hat ein Angebot für ${anfrage.plaetze} Plätze angefragt${
        anfrage.bestellnummer ? ` (Bestellnummer ${anfrage.bestellnummer})` : ''
      }.`,
    });
  });

  const { betreff, zeilen } = anfrageZeilen({
    organisation: k.name,
    kuerzel: k.kuerzel,
    adresse: umgebung.adresse,
    anfrage,
    person: { name: person.name, email: person.email },
    testmodus: dienst.testmodus,
  });
  const gesendet = umgebung.mail
    ? await umgebung.mail
        .senden({
          an: ANBIETER.email,
          betreff,
          text: `${zeilen.map(([n, w]) => `${n}: ${w}`).join('\n')}\n\nDas Angebot entsteht bei Stripe (docs/E7-PLAN.md, Abschnitt 12).\n`,
          html: `<table>${zeilen
            .map(([n, w]) => `<tr><th align="left" valign="top">${html(n)}</th><td>${html(w).replace(/\n/g, '<br>')}</td></tr>`)
            .join('')}</table><p>Das Angebot entsteht bei Stripe (docs/E7-PLAN.md, Abschnitt 12).</p>`,
          ...(person.email ? { antwortAn: person.email } : {}),
        })
        .catch(() => ({ ok: false as const, status: 0 }))
    : { ok: false as const, status: 0 };
  if (!gesendet.ok) {
    // Die Anfrage steht in der Datenbank und im Protokoll; der Betrieb sieht den Fehler im Log.
    console.error(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: 'error',
        message: 'angebotsanfrage_mail_fehlgeschlagen',
        bereich: 'abrechnung',
        status: gesendet.status,
      }),
    );
  }
  return { ok: true };
}

export async function zieheAnfrageZurueck(
  db: Db,
  k: OrgKontext,
  person: Person,
  mail: MailVersand | null,
): Promise<Ergebnis<object>> {
  verlange(k, person, 'abrechnung.verwalten');
  const offen = await db.offerRequest.findFirst({ where: { organizationId: k.organisationId, status: 'open' } });
  if (!offen) return { ok: false, meldung: 'Es gibt keine offene Anfrage.' };
  await db.$transaction(async (tx) => {
    await tx.offerRequest.update({ where: { id: offen.id }, data: { status: 'withdrawn', closedAt: new Date() } });
    await protokolliere(tx, {
      organisationId: k.organisationId,
      person,
      aktion: 'billing.offer_withdrawn',
      zielTyp: 'organization',
      zielId: k.organisationId,
      satz: `${person.name} hat die Angebotsanfrage für ${offen.seats} Plätze zurückgezogen.`,
    });
  });
  // SBS Deutschland soll kein Angebot mehr zu einer zurückgezogenen Anfrage schicken.
  const text = `${person.name} hat die Angebotsanfrage von ${k.name} (${k.kuerzel}) für ${offen.seats} Plätze vom ${datum.format(offen.createdAt)} zurückgezogen.`;
  const gesendet = mail
    ? await mail
        .senden({
          an: ANBIETER.email,
          betreff: `Angebotsanfrage zurückgezogen: ${k.name}`,
          text: `${text}\n`,
          html: `<p>${html(text)}</p>`,
          ...(person.email ? { antwortAn: person.email } : {}),
        })
        .catch(() => ({ ok: false as const, status: 0 }))
    : { ok: false as const, status: 0 };
  if (!gesendet.ok) {
    console.error(
      JSON.stringify({ ts: new Date().toISOString(), level: 'error', message: 'angebotsanfrage_mail_fehlgeschlagen', bereich: 'abrechnung', status: gesendet.status }),
    );
  }
  return { ok: true };
}
