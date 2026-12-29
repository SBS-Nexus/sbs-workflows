import { BetriebAnderswoListe } from '@/components/lernbuehne/auftrags-zettel';
import { betriebAnderswo } from '@/lib/betrieb';
import { otherPaths } from '@/lib/learning-shell';

/** Derselbe Betrieb in PythonPfad und SQLPfad, sofern deren Adressen gesetzt sind. */
export function BetriebAnderswo(): React.ReactElement {
  return (
    <BetriebAnderswoListe
      orte={betriebAnderswo(
        // Einzeln ausgeschrieben: Next.js setzt NEXT_PUBLIC_-Werte nur so beim Bauen ein.
        otherPaths('ai', {
          python: process.env.NEXT_PUBLIC_PYTHONPFAD_URL,
          sql: process.env.NEXT_PUBLIC_SQLPFAD_URL,
          ai: process.env.NEXT_PUBLIC_AIPFAD_URL,
        }),
      )}
    />
  );
}
