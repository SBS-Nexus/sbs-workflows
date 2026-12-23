/**
 * Verzeichnis der prüfpflichtigen Vorgänge, die der Hub schreibt (Fahrplan
 * E07, `ENT-B06`).
 *
 * Organisationen leben seit E5.1 im Hub, also auch ihre Prüfspur: im
 * Prüfprotokoll der Organisation (`audit_entries`, geschrieben über
 * `protokolliere` in `dienst.ts`). AIPfad schreibt nur, was die eigene Person
 * betrifft (Datenauskunft, Kontolöschung; `aipfad/src/server/audit/actions.ts`).
 *
 * Links die Bezeichnung aus dem Verzeichnis im Fahrplan, rechts jede Aktion,
 * unter der der Hub den Vorgang festhält. Ein Vorgang kann mehrere Wege haben:
 * Ein Mitglied kommt per Einladung oder über eine bestätigte Domain hinzu und
 * geht, weil ein Admin es entfernt, weil es selbst austritt oder weil sein
 * Konto gelöscht wurde.
 *
 * `pruefpflicht.integration.test.ts` führt jeden Weg aus und verlangt genau
 * seinen Eintrag. Ein Weg ohne Prüfung oder eine Prüfung ohne Weg lässt den
 * Test scheitern. Wer im Hub einen prüfpflichtigen Vorgang einführt (Kohorten,
 * Zuweisungen, Stilllegen), trägt ihn hier ein und bringt Erzeuger und Prüfung
 * in derselben Änderung mit.
 */
export const PRUEFPFLICHTIGE_VORGAENGE = {
  ORGANIZATION_CREATED: ['organization.created'],
  ORGANIZATION_UPDATED: ['organization.renamed'],
  ORGANIZATION_MEMBER_ADDED: ['invitation.accepted', 'member.joined_by_domain'],
  ORGANIZATION_MEMBER_REMOVED: ['membership.removed', 'membership.left', 'membership.account-deleted'],
  ORGANIZATION_MEMBER_ROLE_CHANGED: ['membership.role-changed'],
} as const satisfies Record<string, readonly string[]>;

export type PruefpflichtigerVorgang = keyof typeof PRUEFPFLICHTIGE_VORGAENGE;

export type PruefpflichtigeAktion = (typeof PRUEFPFLICHTIGE_VORGAENGE)[PruefpflichtigerVorgang][number];

/** Alle Aktionen des Verzeichnisses, jede genau einmal. */
export const PRUEFPFLICHTIGE_AKTIONEN: readonly PruefpflichtigeAktion[] = Object.values(PRUEFPFLICHTIGE_VORGAENGE).flat();
