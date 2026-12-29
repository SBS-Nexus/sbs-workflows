import type { Metadata } from 'next';
import { requirePageUser } from '@/server/auth/session';
import { ladeProjekte } from '@/server/lernen/projekte';
import { BetriebAnderswo, ProjektKarte } from '@/components/projekt/projekt-karte';
import { ButtonLink, EmptyState } from '@/components/ui/primitives';
import { BETRIEB_SATZ } from '@/lib/betrieb';

export const metadata: Metadata = { title: 'Projekte' };

/**
 * Die Projekte.
 *
 * Ein Projekt steht am Ende eines Moduls und ist der Punkt, an dem das Gelernte
 * zum ersten Mal einem Zweck dient: Nicht „schreibe eine Abfrage mit GROUP BY",
 * sondern „das Steuerbüro fragt nach einer Aufstellung". Deshalb steht der
 * Auftrag hier in Prosa und nicht als Anforderungsliste.
 *
 * Es gibt keine Schlösser. Wer Modul 3 noch nicht gelesen hat und das Projekt
 * trotzdem aufmacht, sieht, worauf es hinausläuft – das ist eine Einladung und
 * kein Schummeln.
 */
export default async function ProjekteSeite(): Promise<React.ReactElement> {
  const user = await requirePageUser();

  const projekte = await ladeProjekte(user.id);

  if (projekte.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-display-sm font-black leading-tight tracking-[-0.02em]">Projekte</h1>
        <EmptyState
          title="Noch keine Projekte eingespielt"
          description="Projekte gehören zu den Modulen. Sobald Inhalte eingespielt sind, steht hier etwas zu tun."
          action={<ButtonLink href="/lernen">Zum Lernpfad</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-display-sm font-black leading-tight tracking-[-0.02em]">Projekte</h1>
        <p className="mt-2 max-w-2xl text-lg text-[var(--text-muted)]">
          {BETRIEB_SATZ} Jemand von ihnen hat eine Frage, und die Antwort steckt in den Daten.
          Nichts ist gesperrt, du kannst überall hineinsehen.
        </p>
      </div>

      <ol className="lp-stage-slips">
        {projekte.map((projekt) => (
          <li key={projekt.slug}>
            <ProjektKarte projekt={projekt} />
          </li>
        ))}
      </ol>

      <BetriebAnderswo />
    </div>
  );
}
