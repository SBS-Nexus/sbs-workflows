import type { Rechnungsdaten } from '../../domain/abrechnung/steuer.ts';
import type { Person } from '../../domain/organisation/regeln.ts';
import { protokolliere, type Db, type Ergebnis, type OrgKontext } from '../organisation/dienst.ts';
import type { UstPruefung } from './vies.ts';

/**
 * E7.4a — Vor einer Rechnung ohne Umsatzsteuer: USt-IdNr. bei VIES prüfen,
 * Nachweis (`vat_checks`) und Prüfprotokoll schreiben. Für Kunden in
 * Deutschland gibt es nichts zu prüfen. Gemeinsam für Bestellung (Team) und
 * Angebotsanfrage (Unternehmen, E7.5a).
 */
export async function pruefeUmsatzsteuer(
  db: Db,
  k: OrgKontext,
  person: Person,
  rechnung: Rechnungsdaten,
  ustPruefung: UstPruefung,
): Promise<Ergebnis<object>> {
  if (rechnung.steuerfall !== 'reverse_charge' || !rechnung.ustId) return { ok: true };
  const ustId = rechnung.ustId;
  const pruefung = await ustPruefung.pruefe(ustId);
  if (pruefung.status === 'nicht_erreichbar') {
    return {
      ok: false,
      meldung: 'Die Prüfung der USt-IdNr. bei der EU (VIES) ist gerade nicht erreichbar. Bitte versucht es in ein paar Minuten noch einmal.',
    };
  }
  const gueltig = pruefung.status === 'gueltig';
  const kennung = gueltig ? pruefung.kennung : null;
  // Nachweis für die Rechnung ohne Umsatzsteuer, auch wenn die Nummer nicht gilt.
  await db.vatCheck.create({ data: { organizationId: k.organisationId, vatId: ustId, valid: gueltig, requestIdentifier: kennung } });
  await protokolliere(db, {
    organisationId: k.organisationId,
    person,
    aktion: 'billing.vat_checked',
    zielTyp: 'organization',
    zielId: k.organisationId,
    satz: gueltig
      ? `Die USt-IdNr. ${ustId} ist laut VIES gültig${kennung ? ` (Abfrage ${kennung})` : ''}.`
      : `Die USt-IdNr. ${ustId} ist laut VIES nicht gültig.`,
  });
  if (!gueltig) {
    return {
      ok: false,
      meldung: `Die USt-IdNr. ${ustId} ist laut VIES nicht gültig. Bitte prüft die Nummer; ohne gültige Nummer können wir nicht ohne Umsatzsteuer abrechnen.`,
    };
  }
  return { ok: true };
}
