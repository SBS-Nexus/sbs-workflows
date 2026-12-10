import 'server-only';
import { headers } from 'next/headers';
import { anfrageKennungAus, erzeugeAnfrageKennung } from './anfrage-kennung';

/**
 * E06 — Die Anfrage-Kennung der laufenden Anfrage, für Server Actions,
 * Routen und Dienste. Gesetzt hat sie der Proxy (`anfrage-kennung.ts`).
 *
 * Außerhalb einer Anfrage entsteht eine neue Kennung. Das betrifft Tests ohne
 * nachgebildete Kopfzeilen und eigene Prozesse wie den Kindprozess in
 * `tests/integration/rate-limit-worker.ts`.
 *
 * Signale von Next.js selbst (etwa beim statischen Vorrendern) gehen weiter,
 * statt geschluckt zu werden. Sie tragen ein `digest` (React-Postpone ein
 * eigenes `$$typeof`). `unstable_rethrow` aus `next/navigation` prüft
 * dasselbe, lässt sich aber außerhalb von Next.js nicht laden. Dieses Modul
 * hängt an der Ratenbegrenzung, und die läuft auch dort.
 */
export async function anfrageKennung(): Promise<string> {
  try {
    return anfrageKennungAus(await headers());
  } catch (fehler) {
    if (istSteuersignal(fehler)) throw fehler;
    return erzeugeAnfrageKennung();
  }
}

function istSteuersignal(fehler: unknown): boolean {
  if (typeof fehler !== 'object' || fehler === null) return false;
  return (
    typeof (fehler as { digest?: unknown }).digest === 'string' ||
    (fehler as { $$typeof?: unknown }).$$typeof === Symbol.for('react.postpone')
  );
}
