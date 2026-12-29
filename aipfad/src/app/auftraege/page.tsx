import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { auftraegeMitStand } from '@/server/services/auftrag-service';
import { AppHeader } from '@/components/app/app-header';
import { AuftragKarte } from '@/components/auftraege/auftrags-karte';
import { BetriebAnderswo } from '@/components/auftraege/betrieb-anderswo';
import { SeitenTitel } from '@/components/ui/primitives';
import { AUFTRAGS_STIL } from '@/domain/design/themenfelder';
import { BETRIEB_SATZ } from '@/lib/betrieb';

export const metadata: Metadata = {
  title: 'Aufträge',
  alternates: { canonical: '/auftraege' },
};

/**
 * Aufträge aus dem Betrieb. Alle sind von Anfang an offen; hervorgehoben wird
 * nur der eine, für den schon am meisten gelernt ist.
 */
export default async function AuftraegePage(): Promise<React.ReactElement> {
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const { auftraege, passend } = await auftraegeMitStand(user.id);
  const erledigt = auftraege.filter(({ stand }) => stand.zustand === 'fertig').length;

  return (
    <>
      <AppHeader userName={user.name} />
      <main
        id="hauptinhalt"
        style={AUFTRAGS_STIL as CSSProperties}
        className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12"
      >
        <SeitenTitel
          etikett="Aufträge"
          beschreibung={`${BETRIEB_SATZ} Bei jedem Auftrag wendest du an, was du in mehreren Modulen gelernt hast.`}
        >
          Es gibt etwas zu tun
        </SeitenTitel>
        <p className="-mt-4 mb-8 text-sm font-semibold">
          {erledigt} von {auftraege.length} Aufträgen erledigt
        </p>

        <ul className="lp-stage-slips mb-14">
          {auftraege.map(({ auftrag, stand }) => (
            <li key={auftrag.slug}>
              <AuftragKarte auftrag={auftrag} stand={stand} empfohlen={auftrag.slug === passend} />
            </li>
          ))}
        </ul>

        <BetriebAnderswo />
      </main>
    </>
  );
}
