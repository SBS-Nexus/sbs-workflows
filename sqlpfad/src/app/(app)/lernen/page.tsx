import type { Metadata } from 'next';
import { requirePageUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { ButtonLink, Card, EmptyState, ProgressBar } from '@/components/ui/primitives';
import { ModulWeg } from '@/components/lernbuehne/modul-weg';
import { ProjektKarte } from '@/components/projekt/projekt-karte';
import { ladeProjekte } from '@/server/lernen/projekte';
import { hubLinks } from '@/lib/learning-shell';
import { lernZustand } from '@/lib/learning-stage';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';

export const metadata: Metadata = { title: 'Lernen' };

/**
 * Der Lernpfad.
 *
 * Die Lektionen stehen in der Reihenfolge des Lehrplans und sind alle
 * zugänglich. Es gibt bewusst **keine Schlösser**: Wer aus dem Beruf schon
 * weiß, was ein Primärschlüssel ist, soll Lektion 3 lesen dürfen, ohne vorher
 * zwei Lektionen wegzuklicken. Die Reihenfolge ist eine Empfehlung, keine
 * Schranke – und der Fortschritt zeigt an, was man schon bearbeitet hat, statt
 * den Rest zu verstellen.
 *
 * Offen steht nur ein Modul: das, zu dem ein Verweis führt (`?modul=…`), sonst
 * das erste, in dem noch etwas zu tun ist.
 */
export default async function LernenSeite({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string | string[] }>;
}): Promise<React.ReactElement> {
  const user = await requirePageUser();

  const modulListe = await prisma.courseModule.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { order: 'asc' },
    include: {
      lessons: {
        where: { status: 'PUBLISHED' },
        orderBy: { order: 'asc' },
        select: { id: true, slug: true, title: true, estimatedMinutes: true },
      },
    },
  });

  const fortschritt = new Map(
    (
      await prisma.lessonProgress.findMany({
        where: { userId: user.id },
        select: { lessonId: true, state: true },
      })
    ).map((eintrag) => [eintrag.lessonId, eintrag.state]),
  );

  if (modulListe.length === 0) {
    // Ohne Inhalte gibt es hier nichts zu tun; der nächste Schritt führt zu
    // den anderen Pfaden im Hub – nur, wenn seine Adresse konfiguriert ist.
    const hub = hubLinks(process.env.NEXT_PUBLIC_LEARNING_HUB_URL);
    return (
      <div className="space-y-6">
        <h1 className="text-display-sm font-black leading-tight tracking-[-0.02em]">Lernpfad</h1>
        <EmptyState
          title="Noch keine Lektionen eingespielt"
          description="Auf dieser Installation sind noch keine Inhalte vorhanden. Sobald sie eingespielt sind, beginnt hier dein Weg."
          action={
            hub ? (
              <ButtonLink href={hub.home} variant="secondary">
                Andere Lernpfade ansehen
              </ButtonLink>
            ) : undefined
          }
        />
      </div>
    );
  }

  const pfadModule = modulListe.map((modul) => ({
    slug: modul.slug,
    titel: modul.title,
    text: modul.description,
    order: modul.order,
    stil: themeStyle(moduleTheme(modul.order)),
    lektionen: modul.lessons.map((lektion) => ({
      slug: lektion.slug,
      titel: lektion.title,
      href: `/lernen/${lektion.slug}`,
      minuten: lektion.estimatedMinutes,
      zustand: lernZustand(fortschritt.get(lektion.id)),
    })),
  }));
  const alle = pfadModule.flatMap((modul) =>
    modul.lektionen.map((lektion) => ({ modul, lektion })),
  );
  const fertig = alle.filter(({ lektion }) => lektion.zustand === 'fertig').length;
  const naechste = alle.find(({ lektion }) => lektion.zustand !== 'fertig');

  const passend = (await ladeProjekte(user.id)).find((projekt) => projekt.empfohlen);

  const { modul: gewuenscht } = await searchParams;
  const aktuell = pfadModule.find((modul) => modul.slug === gewuenscht) ?? naechste?.modul;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Lernpfad</h1>
      <p className="mt-2 text-[var(--text-muted)]">
        Die Reihenfolge ist eine Empfehlung, keine Schranke. Du kannst jede Lektion öffnen, wann du
        willst.
      </p>

      {/* Genau eine Empfehlung, was jetzt dran ist. */}
      <Card className="mt-6" emphasis="accent">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {naechste ? (
            <ModulZeichen
              modul={naechste.modul.slug}
              order={naechste.modul.order}
              zustand="begonnen"
              groesse="lg"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-18 shrink-0 items-center justify-center rounded-[28%] border-2 border-[var(--accent)] text-[var(--accent)] sm:size-20"
            >
              <Icon name="projekte" size={36} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--accent)]">Nächster Schritt</p>
            <p className="mt-0.5 text-xl font-bold leading-snug tracking-tight">
              {naechste ? naechste.lektion.titel : 'Alle Lektionen geschafft'}
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {naechste
                ? `${naechste.modul.titel} · etwa ${naechste.lektion.minuten} Minuten`
                : 'In den Projekten wendest du alles zusammen an.'}
            </p>
          </div>
          <ButtonLink href={naechste ? naechste.lektion.href : '/projekte'} size="lg">
            {!naechste
              ? 'Zu den Projekten'
              : naechste.lektion.zustand === 'begonnen'
                ? 'Weiterlernen'
                : 'Lektion starten'}
            <Icon name="vor" size={18} />
          </ButtonLink>
        </div>
      </Card>

      <div className="mt-6 space-y-2">
        <ProgressBar
          value={fertig}
          max={alle.length}
          label={`Lernpfad: ${fertig} von ${alle.length} Lektionen abgeschlossen`}
        />
        <p className="text-sm text-[var(--text-muted)]">
          {fertig} von {alle.length} Lektionen abgeschlossen
        </p>
      </div>

      <section aria-labelledby="module" className="mt-10">
        <h2 id="module" className="mb-3 text-xl font-bold tracking-tight">
          Deine Module
        </h2>
        <ModulWeg
          module={pfadModule}
          aktuell={aktuell?.slug}
          zeichen={(slug, zustand) => (
            <ModulZeichen
              modul={slug}
              order={pfadModule.find((modul) => modul.slug === slug)?.order ?? 0}
              zustand={zustand}
            />
          )}
        />
      </section>

      {passend ? (
        <section aria-labelledby="aus-dem-betrieb" className="mt-12">
          <h2 id="aus-dem-betrieb" className="text-xl font-bold tracking-tight">
            Aus dem Betrieb
          </h2>
          <p className="mb-4 mt-1 text-sm text-[var(--text-muted)]">
            Ein Projekt, das zu deinem Stand passt. Jemand braucht deine Antwort wirklich.
          </p>
          <ProjektKarte projekt={passend} />
          <ButtonLink href="/projekte" variant="ghost" className="mt-3">
            Alle Projekte
            <Icon name="vor" size={18} />
          </ButtonLink>
        </section>
      ) : null}
    </div>
  );
}
