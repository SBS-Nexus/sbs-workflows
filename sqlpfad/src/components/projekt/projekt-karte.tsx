import { AuftragsKarte, BetriebAnderswoListe } from '@/components/lernbuehne/auftrags-zettel';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { betriebAnderswo } from '@/lib/betrieb';
import { otherPaths } from '@/lib/learning-shell';
import type { ProjektEintrag } from '@/server/lernen/projekte';

/** Ein Projekt als Zettel, in der Farbe seines Moduls. */
export function ProjektKarte({ projekt }: { projekt: ProjektEintrag }): React.ReactElement {
  return (
    <AuftragsKarte
      href={`/projekte/${projekt.slug}`}
      von={projekt.von}
      titel={projekt.titel}
      text={projekt.kurz}
      angabe={angabeVon(projekt)}
      zustand={projekt.zustand}
      empfohlen={projekt.empfohlen}
      stil={themeStyle(moduleTheme(projekt.modul?.order ?? 0))}
    />
  );
}

function angabeVon({ zustand, modul }: ProjektEintrag): string {
  if (zustand === 'fertig') return 'Abgegeben';
  const herkunft = modul ? `Braucht: ${modul.titel}` : 'Ohne Modul';
  return zustand === 'begonnen' ? `In Arbeit · ${herkunft}` : herkunft;
}

/** Derselbe Betrieb in PythonPfad und AIPfad, sofern deren Adressen gesetzt sind. */
export function BetriebAnderswo(): React.ReactElement {
  return (
    <BetriebAnderswoListe
      orte={betriebAnderswo(
        // Einzeln ausgeschrieben: Next.js setzt NEXT_PUBLIC_-Werte nur so beim Bauen ein.
        otherPaths('sql', {
          python: process.env.NEXT_PUBLIC_PYTHONPFAD_URL,
          sql: process.env.NEXT_PUBLIC_SQLPFAD_URL,
          ai: process.env.NEXT_PUBLIC_AIPFAD_URL,
        }),
      )}
    />
  );
}
