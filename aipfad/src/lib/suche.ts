/**
 * Entfernt Diakritika für eine tolerante Suche (z. B. "ausfuhren" → "ausführen" findet).
 *
 * Eigene Datei, damit Suchfelder im Browser nicht über `reference-index.ts`
 * alle Begriffe und Befehle mitladen.
 */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
