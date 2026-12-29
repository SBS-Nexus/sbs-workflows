/**
 * Bei welchem Schritt eine Lektion aufgeht.
 *
 * Schritt 1 ist die Idee, ab Schritt 2 folgen die Aufgaben. Wer schon etwas
 * gelöst hat, will nicht noch einmal am Text vorbei, sondern zur ersten
 * offenen Aufgabe. Wer eine abgeschlossene Lektion öffnet, schlägt meistens
 * nach und beginnt deshalb wieder bei der Idee.
 */
export function anfangsSchritt(geloest: readonly boolean[], abgeschlossen: boolean): number {
  if (abgeschlossen || !geloest.includes(true)) return 1;
  const offen = geloest.indexOf(false);
  return (offen === -1 ? geloest.length : offen) + 2;
}
