import { auftragAusEntwurf, type Auftrag } from '@/domain/auftraege/auftrag';
import { anfrageElektropruefung } from './01-anfrage-elektropruefung';
import { anfahrtSkript } from './02-anfahrt-skript';
import { werkstattNachschlagen } from './03-werkstatt-nachschlagen';
import { anfragenAnlegen } from './04-anfragen-anlegen';
import { terminhelfer } from './05-terminhelfer';
import { lohntSichDas } from './06-lohnt-sich-das';

/**
 * Alle Aufträge aus dem Betrieb, in der Reihenfolge des Kurses: Was der erste
 * braucht, kommt früh im Lehrplan vor.
 *
 * Enthält Lösungen. Nur auf dem Server und in Skripten benutzen; die
 * Oberfläche bekommt Aufgaben über `getPublicExercise()`.
 */
export const AUFTRAEGE: readonly Auftrag[] = [
  anfrageElektropruefung,
  anfahrtSkript,
  werkstattNachschlagen,
  anfragenAnlegen,
  terminhelfer,
  lohntSichDas,
].map(auftragAusEntwurf);
