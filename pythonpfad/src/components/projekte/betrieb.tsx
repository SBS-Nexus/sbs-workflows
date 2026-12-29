import { AuftragsKarte, BetriebAnderswoListe } from '@/components/lernbuehne/auftrags-zettel';
import { PROJECT_THEME, themeStyle } from '@/domain/design/module-theme';
import { betriebAnderswo } from '@/lib/betrieb';
import { otherPaths } from '@/lib/learning-shell';
import type { BetriebsProjekt } from '@/server/services/betrieb-service';

/** Ein Projekt aus dem Betrieb als Zettel, in der Bereichsfarbe der Projekte. */
export function BetriebsKarte({ projekt }: { projekt: BetriebsProjekt }): React.ReactElement {
  return (
    <AuftragsKarte
      href={`/projekte/${projekt.slug}`}
      von={projekt.von}
      titel={projekt.titel}
      text={projekt.kurz}
      angabe={projekt.angabe}
      zustand={projekt.zustand}
      empfohlen={projekt.empfohlen}
      stil={themeStyle(PROJECT_THEME)}
    />
  );
}

/** Derselbe Betrieb in AIPfad und SQLPfad, sofern deren Adressen gesetzt sind. */
export function BetriebAnderswo(): React.ReactElement {
  return (
    <BetriebAnderswoListe
      orte={betriebAnderswo(
        // Einzeln ausgeschrieben: Next.js setzt NEXT_PUBLIC_-Werte nur so beim Bauen ein.
        otherPaths('python', {
          python: process.env.NEXT_PUBLIC_PYTHONPFAD_URL,
          sql: process.env.NEXT_PUBLIC_SQLPFAD_URL,
          ai: process.env.NEXT_PUBLIC_AIPFAD_URL,
        }),
      )}
    />
  );
}
