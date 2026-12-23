import {
  ABO_STATUS_TEXT,
  orgStatusAusAbo,
  PREIS_SCHLUESSEL,
  pruefeBestellung,
  ZAHLWEISE_NAME,
  zahlweiseAusIntervall,
  type BestellEingabe,
  type OrgStatus,
} from '../../domain/abrechnung/regeln.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { ABRECHNUNG, protokolliere, sperre, verlange, type Db, type Ergebnis, type OrgKontext } from '../organisation/dienst.ts';
import { pruefeUmsatzsteuer } from './steuerpruefung.ts';
import type { UstPruefung } from './vies.ts';
import { EreignisUngueltig, type AboStand, type Zahlungsdienst } from './zahlungsdienst.ts';

/**
 * E7.2 — Abo einer Organisation (docs/E7-PLAN.md). Bestellung und Portal
 * laufen über den `Zahlungsdienst`; den Stand der Plattform ändern nur die
 * Webhooks. Jede Änderung steht im Prüfprotokoll.
 */

/** Handelnde Instanz für Einträge, die aus Webhooks entstehen. */

const datum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });

export type AboUebersicht = {
  /** E7.5a: `Unternehmen` bei Kauf auf Rechnung (Angebot), sonst `Team`. */
  plan: 'Team' | 'Unternehmen';
  status: string;
  statusText: string;
  zahlweise: string;
  /** E7.5a: bezahlt per Rechnung (Überweisung) statt per Karte oder Lastschrift. */
  perRechnung: boolean;
  plaetze: number;
  laufzeitEnde: Date | null;
  kuendigungZumEnde: boolean;
  testmodus: boolean;
} | null;

export async function aboUebersicht(db: Db, k: OrgKontext, person: Person): Promise<AboUebersicht> {
  verlange(k, person, 'abrechnung.verwalten');
  const abo = await db.billingSubscription.findUnique({ where: { organizationId: k.organisationId } });
  if (!abo) return null;
  const zahlweise = zahlweiseAusIntervall(abo.interval);
  const perRechnung = abo.collectionMethod === 'send_invoice';
  return {
    plan: perRechnung ? 'Unternehmen' : 'Team',
    status: abo.status,
    statusText: ABO_STATUS_TEXT[abo.status] ?? abo.status,
    zahlweise: zahlweise ? ZAHLWEISE_NAME[zahlweise] : abo.interval,
    perRechnung,
    plaetze: abo.quantity,
    laufzeitEnde: abo.currentPeriodEnd,
    kuendigungZumEnde: abo.cancelAtPeriodEnd,
    testmodus: abo.testMode,
  };
}

const LAUFEND = new Set(['active', 'trialing', 'past_due', 'incomplete']);
/** Abos, für die bezahlt wird oder die Testphase läuft; `incomplete` (etwa SEPA in Prüfung) zählt noch nicht. */
const BEZAHLT = new Set(['active', 'trialing', 'past_due']);

/** Was die Bestellung für die Umsatzsteuer braucht (E7.4a). */
export type Steuerumgebung = {
  /** Steuersatz 19 % bei Stripe (`STRIPE_STEUERSATZ_DE`); Pflicht für Kunden in Deutschland. */
  steuersatzId: string | null;
  ustPruefung: UstPruefung;
};

export async function starteBestellung(
  db: Db,
  k: OrgKontext,
  person: Person,
  eingabe: BestellEingabe,
  dienst: Zahlungsdienst,
  adressen: { erfolg: string; abbruch: string },
  steuer: Steuerumgebung,
): Promise<Ergebnis<{ adresse: string }>> {
  verlange(k, person, 'abrechnung.verwalten');
  const [org, belegt, abo] = await Promise.all([
    db.organization.findUniqueOrThrow({ where: { id: k.organisationId }, select: { stripeCustomerId: true } }),
    db.membership.count({ where: { organizationId: k.organisationId, role: 'LEARNER' } }),
    db.billingSubscription.findUnique({ where: { organizationId: k.organisationId }, select: { status: true } }),
  ]);
  if (abo && LAUFEND.has(abo.status)) {
    return { ok: false, meldung: 'Es gibt schon ein Abo. Plätze, Zahlart und Kündigung verwaltet ihr unter „Abo verwalten“.' };
  }
  const geprueft = pruefeBestellung(eingabe, belegt);
  if (!geprueft.ok) return { ok: false, meldung: geprueft.grund };
  const { zahlweise, plaetze, rechnung } = geprueft.bestellung;
  const inland = rechnung.steuerfall === 'inland';
  // Ohne Steuersatz ginge eine Rechnung ohne Umsatzsteuer an eine deutsche Firma.
  if (inland && !steuer.steuersatzId) {
    return { ok: false, meldung: 'Die Umsatzsteuer ist beim Zahlungsanbieter noch nicht eingerichtet. Bitte meldet euch bei uns.' };
  }

  const preisId = await dienst.preisId(PREIS_SCHLUESSEL[zahlweise]);
  if (!preisId) return { ok: false, meldung: 'Die Preise sind beim Zahlungsanbieter noch nicht eingerichtet. Bitte meldet euch bei uns.' };

  const steuerOk = await pruefeUmsatzsteuer(db, k, person, rechnung, steuer.ustPruefung);
  if (!steuerOk.ok) return steuerOk;

  const kundeId = await dienst.kunde({
    kundeId: org.stripeCustomerId,
    rechnung,
    email: person.email,
    organisationId: k.organisationId,
  });
  if (kundeId !== org.stripeCustomerId) {
    await db.organization.update({ where: { id: k.organisationId }, data: { stripeCustomerId: kundeId } });
  }
  const adresse = await dienst.checkout({
    kundeId,
    preisId,
    plaetze,
    organisationId: k.organisationId,
    steuersatzId: inland ? steuer.steuersatzId : null,
    erfolg: adressen.erfolg,
    abbruch: adressen.abbruch,
  });
  await protokolliere(db, {
    organisationId: k.organisationId,
    person,
    aktion: 'billing.checkout_started',
    zielTyp: 'organization',
    zielId: k.organisationId,
    satz: `${person.name} hat die Bestellung des Team-Abos begonnen (${plaetze} Plätze, ${ZAHLWEISE_NAME[zahlweise]}, ${
      inland ? 'mit 19 % Umsatzsteuer' : 'ohne Umsatzsteuer (Reverse Charge)'
    }).`,
  });
  return { ok: true, adresse };
}

export async function oeffnePortal(
  db: Db,
  k: OrgKontext,
  person: Person,
  dienst: Zahlungsdienst,
  rueckkehr: string,
): Promise<Ergebnis<{ adresse: string }>> {
  verlange(k, person, 'abrechnung.verwalten');
  const org = await db.organization.findUniqueOrThrow({ where: { id: k.organisationId }, select: { stripeCustomerId: true } });
  if (!org.stripeCustomerId) return { ok: false, meldung: 'Für diese Organisation gibt es noch kein Abo.' };
  return { ok: true, adresse: await dienst.portal({ kundeId: org.stripeCustomerId, rueckkehr }) };
}

/** Spiegelt den aktuellen Stand eines Abos in die Plattform. */
async function spiegeleAbo(db: Db, stand: AboStand): Promise<void> {
  const org =
    (stand.organisationId
      ? await db.organization.findUnique({ where: { id: stand.organisationId }, select: { id: true } })
      : null) ??
    (stand.kundeId ? await db.organization.findUnique({ where: { stripeCustomerId: stand.kundeId }, select: { id: true } }) : null);
  if (!org) return; // Abo ohne bekannte Organisation: nichts zu tun.

  await db.$transaction(async (tx) => {
    await sperre(tx, org.id);
    const [aktuell, vorher] = await Promise.all([
      tx.organization.findUniqueOrThrow({ where: { id: org.id }, select: { status: true, seats: true } }),
      tx.billingSubscription.findUnique({ where: { organizationId: org.id } }),
    ]);
    const daten = {
      stripeSubscriptionId: stand.id,
      status: stand.status,
      interval: stand.intervall === 'year' ? 'year' : 'month',
      quantity: stand.plaetze,
      currentPeriodEnd: stand.laufzeitEnde,
      cancelAtPeriodEnd: stand.kuendigungZumEnde,
      testMode: stand.testmodus,
      collectionMethod: stand.einzug,
    };
    await tx.billingSubscription.upsert({
      where: { organizationId: org.id },
      create: { organizationId: org.id, ...daten },
      update: daten,
    });
    const status: OrgStatus = orgStatusAusAbo(stand.status, aktuell.status);
    const laufend = status === 'ACTIVE';
    await tx.organization.update({
      where: { id: org.id },
      data: {
        status,
        stripeCustomerId: stand.kundeId || undefined,
        // Plätze folgen dem laufenden Abo; ein beendetes lässt sie stehen.
        ...(laufend && stand.plaetze > 0 ? { seats: stand.plaetze } : {}),
      },
    });

    const eintrag = (aktion: string, satz: string) =>
      protokolliere(tx, { organisationId: org.id, person: ABRECHNUNG, aktion, zielTyp: 'subscription', zielId: stand.id, satz });
    const zahlweise = zahlweiseAusIntervall(daten.interval);
    const zw = zahlweise ? ZAHLWEISE_NAME[zahlweise] : daten.interval;

    const perRechnung = stand.einzug === 'send_invoice';
    if (laufend && (!vorher || vorher.stripeSubscriptionId !== stand.id || !BEZAHLT.has(vorher.status))) {
      await eintrag(
        'billing.subscription_started',
        perRechnung
          ? `Das Abo für Unternehmen ist aktiv: ${stand.plaetze} Plätze, ${zw}, Zahlung per Rechnung.`
          : `Das Team-Abo ist aktiv: ${stand.plaetze} Plätze, ${zw}.`,
      );
      // E7.5a: Mit dem laufenden Abo ist eine offene Angebotsanfrage erledigt.
      const geschlossen = await tx.offerRequest.updateMany({
        where: { organizationId: org.id, status: 'open' },
        data: { status: 'accepted', closedAt: new Date() },
      });
      if (geschlossen.count > 0 && perRechnung) {
        await eintrag('billing.offer_accepted', 'Das Angebot ist angenommen.');
      }
    } else if (vorher && laufend && vorher.quantity !== stand.plaetze) {
      await eintrag('billing.seats_changed', `Die Plätze wurden von ${vorher.quantity} auf ${stand.plaetze} geändert.`);
    }
    if (vorher && !vorher.cancelAtPeriodEnd && stand.kuendigungZumEnde && laufend) {
      await eintrag(
        'billing.cancel_scheduled',
        stand.laufzeitEnde
          ? `Das Abo ist gekündigt und endet am ${datum.format(stand.laufzeitEnde)}.`
          : 'Das Abo ist zum Ende der Laufzeit gekündigt.',
      );
    } else if (vorher?.cancelAtPeriodEnd && !stand.kuendigungZumEnde && laufend) {
      await eintrag('billing.cancel_revoked', 'Die Kündigung des Abos wurde zurückgenommen.');
    }
    if (stand.status === 'past_due' && vorher?.status !== 'past_due') {
      await eintrag('billing.payment_overdue', 'Eine Zahlung ist offen; der Zahlungsanbieter versucht es erneut.');
    }
    if (status === 'SUSPENDED' && aktuell.status !== 'SUSPENDED') {
      await eintrag('billing.subscription_ended', 'Das Abo ist beendet. Die Organisation bleibt lesbar; Einladungen und Beitritte ruhen.');
    }
  });
}

/**
 * Verarbeitet einen Webhook genau einmal. 400 bei ungültiger Signatur, 500
 * bei einem Fehler in der Verarbeitung (der Anbieter stellt dann erneut zu).
 */
export async function verarbeiteEreignis(
  db: Db,
  dienst: Zahlungsdienst,
  rohtext: string,
  signatur: string,
): Promise<{ status: 200 | 400 | 500; ergebnis: 'verarbeitet' | 'doppelt' | 'ignoriert' | 'ungueltig' | 'fehler' }> {
  let ereignis;
  try {
    ereignis = dienst.ereignis(rohtext, signatur);
  } catch (fehler) {
    if (fehler instanceof EreignisUngueltig) return { status: 400, ergebnis: 'ungueltig' };
    throw fehler;
  }
  const bekannt = await db.stripeEvent.findUnique({ where: { id: ereignis.id } });
  if (bekannt?.processedAt) return { status: 200, ergebnis: 'doppelt' };
  if (!bekannt) {
    try {
      await db.stripeEvent.create({ data: { id: ereignis.id, type: ereignis.typ } });
    } catch (fehler) {
      if ((fehler as { code?: string }).code !== 'P2002') throw fehler;
    }
  }

  try {
    const o = ereignis.objekt;
    let ergebnis: 'verarbeitet' | 'ignoriert' = 'verarbeitet';
    switch (ereignis.typ) {
      case 'checkout.session.completed':
        if (o.subscription) await spiegeleAbo(db, await dienst.abo(o.subscription));
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        if (o.id) await spiegeleAbo(db, await dienst.abo(o.id));
        break;
      case 'invoice.paid':
      case 'invoice.payment_failed':
      case 'invoice.overdue': {
        const org = o.customer
          ? await db.organization.findUnique({ where: { stripeCustomerId: o.customer }, select: { id: true } })
          : null;
        if (org) {
          await protokolliere(db, {
            organisationId: org.id,
            person: ABRECHNUNG,
            aktion:
              ereignis.typ === 'invoice.paid'
                ? 'billing.invoice_paid'
                : ereignis.typ === 'invoice.overdue'
                  ? 'billing.invoice_overdue'
                  : 'billing.payment_failed',
            zielTyp: 'invoice',
            zielId: o.id ?? null,
            satz:
              ereignis.typ === 'invoice.paid'
                ? 'Eine Rechnung wurde bezahlt.'
                : ereignis.typ === 'invoice.overdue'
                  ? 'Eine Rechnung ist überfällig: Das Zahlungsziel ist überschritten.'
                  : 'Eine Zahlung ist fehlgeschlagen; der Zahlungsanbieter versucht es erneut.',
          });
        }
        break;
      }
      default:
        ergebnis = 'ignoriert';
    }
    await db.stripeEvent.update({ where: { id: ereignis.id }, data: { processedAt: new Date() } });
    return { status: 200, ergebnis };
  } catch (fehler) {
    // Nur Art und Ereignis, nie die Meldung: Sie kann Kundendaten enthalten.
    console.error(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: 'error',
        message: 'abrechnung_ereignis_fehlgeschlagen',
        bereich: 'abrechnung',
        typ: ereignis.typ,
        fehler: fehler instanceof Error ? fehler.name : 'unbekannt',
      }),
    );
    return { status: 500, ergebnis: 'fehler' };
  }
}
