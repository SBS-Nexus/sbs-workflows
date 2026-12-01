/**
 * E7.3b — Täglicher Blick auf die Testphasen (läuft stündlich, wirkt einmal).
 *
 * 1. Abgelaufene Testphasen werden als beendet vermerkt – auch wenn niemand
 *    die Seite öffnet (sonst geschieht das beim ersten Aufruf, siehe
 *    `kontext`).
 * 2. Admins bekommen 7 Tage und 1 Tag vor dem Ende den freigegebenen Text.
 *    Jede Erinnerung wird vor dem Versand in `trial_reminders` beansprucht
 *    (eindeutig je Organisation und Art). Scheitert der Versand an alle
 *    Admins, wird der Anspruch zurückgegeben und der nächste Lauf versucht es
 *    erneut. Ins Prüfprotokoll kommt nur, was wirklich verschickt wurde.
 */
import { ERINNERUNG_AKTION, erinnerungsMail, faelligeErinnerung, type Erinnerung } from '../../domain/abrechnung/erinnerung.ts';
import { ABRECHNUNG, beendeTestphase, protokolliere, type Db } from '../organisation/dienst.ts';
import type { MailVersand } from '../mail/versand.ts';

const TAG_MS = 24 * 60 * 60 * 1000;
const langesDatum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });

export type LaufErgebnis = {
  beendet: number;
  erinnert: number;
  fehlgeschlagen: number;
  ohneAdresse: number;
  versandAus: boolean;
};

export async function testphaseLauf(
  db: Db,
  versand: MailVersand | null,
  basis: string,
  jetzt = new Date(),
): Promise<LaufErgebnis> {
  const ergebnis: LaufErgebnis = { beendet: 0, erinnert: 0, fehlgeschlagen: 0, ohneAdresse: 0, versandAus: versand === null };

  const abgelaufen = await db.organization.findMany({
    where: { status: 'TRIAL', trialEndsAt: { lte: jetzt } },
    select: { id: true },
  });
  for (const org of abgelaufen) {
    if (await beendeTestphase(db, org.id, jetzt)) ergebnis.beendet += 1;
  }
  if (!versand) return ergebnis;

  const bald = await db.organization.findMany({
    where: { status: 'TRIAL', trialEndsAt: { gt: jetzt, lte: new Date(jetzt.getTime() + 8 * TAG_MS) } },
    select: {
      id: true,
      name: true,
      slug: true,
      trialEndsAt: true,
      trialReminders: { select: { kind: true } },
      memberships: { where: { role: 'ADMIN', email: { not: null } }, select: { email: true, displayName: true } },
    },
  });

  for (const org of bald) {
    if (!org.trialEndsAt) continue;
    const gesendet = new Set(org.trialReminders.map((r) => r.kind as Erinnerung));
    const art = faelligeErinnerung(org.trialEndsAt, jetzt, gesendet);
    if (!art) continue;
    if (org.memberships.length === 0) {
      ergebnis.ohneAdresse += 1;
      continue;
    }

    // Beanspruchen: Gelingt das Einfügen nicht, arbeitet schon ein anderer Lauf daran.
    try {
      await db.trialReminder.create({ data: { organizationId: org.id, kind: art } });
    } catch (fehler) {
      if ((fehler as { code?: string }).code === 'P2002') continue;
      throw fehler;
    }

    let verschickt = 0;
    for (const admin of org.memberships) {
      if (!admin.email) continue;
      const mail = erinnerungsMail({
        art,
        name: admin.displayName,
        organisation: org.name,
        endetAm: org.trialEndsAt,
        adresse: `${basis}/organisation/${org.slug}#org-abo`,
      });
      try {
        const antwort = await versand.senden({ an: admin.email, name: admin.displayName, ...mail });
        if (antwort.ok) verschickt += 1;
        else console.error(JSON.stringify({ level: 'error', message: 'testphase_mail_abgelehnt', bereich: 'abrechnung', status: antwort.status }));
      } catch (fehler) {
        console.error(
          JSON.stringify({ level: 'error', message: 'testphase_mail_fehlgeschlagen', bereich: 'abrechnung', fehler: fehler instanceof Error ? fehler.name : 'unbekannt' }),
        );
      }
    }

    if (verschickt === 0) {
      await db.trialReminder.deleteMany({ where: { organizationId: org.id, kind: art } });
      ergebnis.fehlgeschlagen += 1;
      continue;
    }
    const wann = art === '1' ? 'morgen' : `am ${langesDatum.format(org.trialEndsAt)}`;
    await protokolliere(db, {
      organisationId: org.id,
      person: ABRECHNUNG,
      aktion: ERINNERUNG_AKTION[art],
      zielTyp: 'organization',
      zielId: org.id,
      satz: `Die Erinnerung, dass die Testphase ${wann} endet, ging an ${verschickt} ${verschickt === 1 ? 'Admin' : 'Admins'}.`,
    });
    ergebnis.erinnert += 1;
  }
  return ergebnis;
}
