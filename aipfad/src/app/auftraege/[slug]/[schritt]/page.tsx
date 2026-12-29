import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import {
  auftraegeMitStand,
  auftragMitSlug,
  type AuftragMitStand,
  type AuftragsLektion,
} from '@/server/services/auftrag-service';
import { getPublicExercise, getRevealedHints } from '@/server/services/exercise-service';
import { AppHeader } from '@/components/app/app-header';
import { AuftragKarte } from '@/components/auftraege/auftrags-karte';
import { BetriebAnderswo } from '@/components/auftraege/betrieb-anderswo';
import { ExerciseRunner } from '@/components/exercise/exercise-runner';
import { AuftragsZettel } from '@/components/lernbuehne/auftrags-zettel';
import { BuehnenKopf } from '@/components/lernbuehne/buehnen-kopf';
import { SchrittLeiste } from '@/components/lernbuehne/schritt-leiste';
import {
  ZEICHEN_LEICHT,
  ZEICHEN_STRICH,
  ZeichenRahmen,
} from '@/components/lernbuehne/zeichen-rahmen';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { ButtonLink, Callout } from '@/components/ui/primitives';
import type { AuftragsZiel } from '@/domain/auftraege/auftrag';
import { AUFTRAGS_STIL, kurzTitel } from '@/domain/design/themenfelder';
import { auftragsSchritte, ZUSTAND_NAME, type LernZustand } from '@/lib/learning-stage';

interface AuftragsSeitenProps {
  params: Promise<{ slug: string; schritt: string }>;
}

export async function generateMetadata({ params }: AuftragsSeitenProps): Promise<Metadata> {
  return { title: auftragMitSlug((await params).slug)?.titel ?? 'Auftrag' };
}

/**
 * Ein Auftrag auf der Lernbühne (docs/LERNERLEBNIS.md, Etappe 4): vorn der
 * Zettel, dann je Schritt ein Ziel, am Ende das Ergebnis aus allen Stücken.
 */
export default async function AuftragsSeite({
  params,
}: AuftragsSeitenProps): Promise<React.ReactElement> {
  const { slug, schritt } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/anmelden');
  if (!user.onboardingCompleted) redirect('/onboarding');

  const { auftraege, passend } = await auftraegeMitStand(user.id);
  const eintrag = auftraege.find(({ auftrag }) => auftrag.slug === slug);
  if (!eintrag) notFound();
  const { auftrag, stand, lektionen } = eintrag;

  const schritte = auftragsSchritte(stand.ziele.map((z) => ({ bestanden: z.erledigt })));
  const aktuell = Number(schritt);
  if (!Number.isInteger(aktuell) || aktuell < 1 || aktuell > schritte.length) notFound();

  const adresse = (ziel: number): string => `/auftraege/${slug}/${ziel}`;
  const zielNummer = aktuell - 2;
  const ziel = auftrag.ziele[zielNummer];
  const zielErledigt = stand.ziele[zielNummer]?.erledigt ?? false;
  // Vom Zettel aus geht es beim ersten offenen Ziel weiter.
  const erstesOffene = stand.ziele.findIndex((z) => !z.erledigt);
  const weiter = aktuell === 1 && erstesOffene > 0 ? erstesOffene + 2 : aktuell + 1;

  return (
    <>
      <AppHeader userName={user.name} />
      <main id="hauptinhalt" style={AUFTRAGS_STIL as CSSProperties}>
        <BuehnenKopf
          zeichen={<AuftragsZeichen zustand="fertig" />}
          ort={{ name: 'Aufträge', href: '/auftraege' }}
          titel={auftrag.titel}
          stil={AUFTRAGS_STIL}
        >
          <p className="lp-stage-count">
            Schritt {aktuell} von {schritte.length}
            <span className="lp-stage-only-narrow"> · {schritte[aktuell - 1]?.name}</span>
            {aktuell === 1 ? ` · etwa ${auftrag.minuten} Minuten` : null}
          </p>
          <SchrittLeiste
            schritte={schritte}
            aktuell={aktuell}
            adresse={adresse}
            name="Schritte dieses Auftrags"
          />
        </BuehnenKopf>

        <div className="lp-stage-body">
          {aktuell === 1 ? <ZettelSchritt eintrag={eintrag} adresse={adresse} /> : null}
          {ziel ? (
            <ZielSchritt
              ziel={ziel}
              erledigt={zielErledigt}
              lektion={lektionen[zielNummer]}
              userId={user.id}
            />
          ) : null}
          {aktuell === schritte.length ? (
            <ErgebnisSchritt
              eintrag={eintrag}
              adresse={adresse}
              naechster={auftraege.find((a) => a.auftrag.slug === passend && a !== eintrag)}
            />
          ) : null}

          <nav aria-label="Zwischen den Schritten" className="lp-stage-nav mt-10">
            {aktuell > 1 ? (
              <ButtonLink href={adresse(aktuell - 1)} variant="ghost">
                <Icon name="arrowLeft" size={18} />
                Zurück
              </ButtonLink>
            ) : (
              <span />
            )}
            {aktuell < schritte.length ? (
              <ButtonLink
                href={adresse(weiter)}
                variant={ziel && !zielErledigt ? 'secondary' : 'primary'}
              >
                {aktuell > 1
                  ? 'Weiter'
                  : stand.zustand === 'offen'
                    ? 'Anfangen'
                    : stand.zustand === 'begonnen'
                      ? 'Weitermachen'
                      : 'Noch einmal ansehen'}
                <Icon name="arrowRight" size={18} />
              </ButtonLink>
            ) : (
              <ButtonLink href="/auftraege" variant="secondary">
                Alle Aufträge
              </ButtonLink>
            )}
          </nav>
        </div>
      </main>
    </>
  );
}

/** Ein Zettel vom Block. Gilt für alle Aufträge, sie unterscheidet der Name. */
function AuftragsZeichen({
  zustand,
  className,
}: {
  zustand: LernZustand;
  className?: string;
}): React.ReactElement {
  return (
    <ZeichenRahmen
      stil={AUFTRAGS_STIL}
      zustand={zustand}
      groesse={className ? 'lg' : 'md'}
      className={className}
    >
      <path d="M12 8h24v32l-6-4-6 4-6-4-6 4Z" style={ZEICHEN_LEICHT} />
      <path d="M18 17h12M18 25h7" {...ZEICHEN_STRICH} />
    </ZeichenRahmen>
  );
}

function ZettelSchritt({
  eintrag: { auftrag, stand, lektionen },
  adresse,
}: {
  eintrag: AuftragMitStand;
  adresse: (schritt: number) => string;
}): React.ReactElement {
  const bekannte = lektionen.filter((lektion) => lektion !== undefined);
  return (
    <div className="space-y-8">
      <AuftragsZettel
        von={auftrag.von}
        nachricht={<p>{auftrag.nachricht}</p>}
        zielTitel="Deine Ziele"
        ziele={auftrag.ziele.map((ziel, i) => ({
          text: ziel.ziel,
          erledigt: stand.ziele[i]?.erledigt,
          href: adresse(i + 2),
        }))}
        erledigt={stand.zustand === 'fertig'}
      />

      {bekannte.length > 0 ? (
        <section aria-labelledby="grundlagen">
          <h2 id="grundlagen" className="lp-stage-h">
            Hier steht, was du brauchst
          </h2>
          <p className="mt-1 text-[var(--fg-muted)]">
            Du kannst sofort anfangen. Wenn etwas fehlt, lies es in der Lektion nach.
          </p>
          <ul className="lp-stage-rows mt-3">
            {bekannte.map((lektion) => (
              <li key={lektion.slug}>
                <Link href={`/lektion/${lektion.slug}/1`} prefetch={false} className="lp-stage-row">
                  <ModulZeichen modul={lektion.modul.slug} zustand={lektion.zustand} groesse="sm" />
                  <span className="lp-stage-row-title">
                    {lektion.titel}
                    <span className="block text-sm font-normal text-[var(--fg-muted)]">
                      {kurzTitel(lektion.modul.titel)}
                    </span>
                  </span>{' '}
                  <span className="lp-stage-row-note">
                    {lektion.zustand === 'offen'
                      ? `${lektion.minuten} Min.`
                      : ZUSTAND_NAME[lektion.zustand]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

async function ZielSchritt({
  ziel,
  erledigt,
  lektion,
  userId,
}: {
  ziel: AuftragsZiel;
  erledigt: boolean;
  lektion: AuftragsLektion | undefined;
  userId: string;
}): Promise<React.ReactElement> {
  const [exercise, hinweise] = await Promise.all([
    getPublicExercise(ziel.aufgabe.slug),
    getRevealedHints(userId, ziel.aufgabe.slug),
  ]);
  if (!exercise) notFound();
  return (
    <div className="space-y-8">
      <ExerciseRunner
        key={exercise.slug}
        exercise={exercise}
        initialRevealedHints={hinweise}
        seiteAuffrischen
      />
      {erledigt ? (
        <section aria-labelledby="stueck">
          <h2 id="stueck" className="lp-stage-h">
            Das liegt jetzt auf dem Tisch
          </h2>
          <div className="lp-stage lp-stage-piece mt-3" data-zustand="fertig">
            <h3 className="font-semibold">{ziel.stueck.titel}</h3>
            <p className="mt-1">{ziel.stueck.text}</p>
          </div>
        </section>
      ) : null}
      {lektion ? (
        <p className="text-sm text-[var(--fg-muted)]">
          Zum Nachlesen:{' '}
          <Link href={`/lektion/${lektion.slug}/1`} prefetch={false} className="underline">
            {lektion.titel}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

/** Was aus den Zielen geworden ist. Fehlendes bleibt sichtbar, ohne die Lösung zu verraten. */
function ErgebnisSchritt({
  eintrag: { auftrag, stand },
  adresse,
  naechster,
}: {
  eintrag: AuftragMitStand;
  adresse: (schritt: number) => string;
  naechster: AuftragMitStand | undefined;
}): React.ReactElement {
  const fertig = stand.zustand === 'fertig';
  return (
    <div className="space-y-10">
      {fertig ? (
        <section aria-labelledby="abschluss" className="lp-stage-finish">
          <AuftragsZeichen zustand="fertig" className="lp-stage-stamp" />
          <h2 id="abschluss" className="mt-4 text-2xl font-bold tracking-tight">
            Auftrag erledigt
          </h2>
          <p className="mt-1.5 max-w-md">{auftrag.ergebnis.text}</p>
        </section>
      ) : (
        <Callout tone="info" title="Noch nicht ganz">
          <p>
            {stand.erledigt} von {stand.gesamt} Zielen erreicht. Jedes Ziel legt ein Stück auf den
            Tisch. Zusammen ergeben sie das, was gebraucht wird.
          </p>
        </Callout>
      )}

      <section aria-labelledby="ergebnis">
        <h2 id="ergebnis" className="lp-stage-h">
          {auftrag.ergebnis.titel}
        </h2>
        <ol className="lp-stage mt-4 space-y-3">
          {auftrag.ziele.map((ziel, i) =>
            stand.ziele[i]?.erledigt ? (
              <li key={ziel.slug} className="lp-stage-piece" data-zustand="fertig">
                <h3 className="font-semibold">{ziel.stueck.titel}</h3>
                <p className="mt-1">{ziel.stueck.text}</p>
              </li>
            ) : (
              <li key={ziel.slug} className="lp-stage-piece" data-zustand="offen">
                <p>Fehlt noch: {ziel.ziel}</p>
                <Link href={adresse(i + 2)} prefetch={false} className="lp-stage-chip mt-2">
                  Ziel {i + 1} öffnen
                </Link>
              </li>
            ),
          )}
        </ol>
      </section>

      {naechster && fertig ? (
        <section aria-labelledby="anschluss">
          <h2 id="anschluss" className="lp-stage-h mb-3">
            Der nächste Zettel
          </h2>
          <AuftragKarte auftrag={naechster.auftrag} stand={naechster.stand} />
        </section>
      ) : null}

      <BetriebAnderswo />
    </div>
  );
}
