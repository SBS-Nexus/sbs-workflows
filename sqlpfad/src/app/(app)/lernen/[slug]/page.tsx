import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requirePageUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { Lektionstext } from '@/components/inhalt/lektionstext';
import { SchemaExplorer } from '@/components/sql/schema-explorer';
import { UEBUNGSDATEN } from '@/content';
import { type AufgabenAnsicht } from '@/components/aufgabe/aufgaben-karte';
import { Lektionsbuehne } from '@/components/aufgabe/lektionsbuehne';
import { ladeLektionsstand } from '@/server/lernen/lektionsstand';
import { baueAufgabenAnsicht } from '@/server/lernen/aufgaben-ansicht';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lektion = await prisma.lesson.findUnique({ where: { slug }, select: { title: true } });
  return { title: lektion?.title ?? 'Lektion' };
}

/**
 * Eine Lektion.
 *
 * Hier entsteht, was die Lektion braucht. Wie sie Schritt für Schritt
 * abläuft, steht in `Lektionsbuehne`.
 *
 * Der Fortschritt wird beim Öffnen auf IN_PROGRESS gesetzt, aber ein bereits
 * abgeschlossener Stand wird **nicht** zurückgesetzt. Wer eine Lektion zum
 * Nachschlagen erneut öffnet, verliert sonst eine Angabe, die er sich verdient
 * hat.
 */
export default async function LektionsSeite({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.ReactElement> {
  const user = await requirePageUser();
  const { slug } = await params;

  const lektion = await prisma.lesson.findUnique({
    where: { slug },
    include: {
      module: { select: { title: true, slug: true, order: true } },
      practiceSchema: { select: { slug: true } },
      exercises: { where: { status: 'PUBLISHED' }, orderBy: { order: 'asc' } },
    },
  });

  if (!lektion || lektion.status !== 'PUBLISHED') notFound();

  // Anlegen, falls es ihn noch nicht gibt, sonst nichts anfassen: Ein COMPLETED
  // bleibt bestehen. In einer einzigen Anweisung, denn wer zwei Schritte
  // gleichzeitig in neuen Tabs öffnet, bekam mit `upsert` einen Serverfehler.
  await prisma.lessonProgress.createMany({
    data: [{ userId: user.id, lessonId: lektion.id, state: 'IN_PROGRESS', startedAt: new Date() }],
    skipDuplicates: true,
  });

  const datensatz = UEBUNGSDATEN.find((eintrag) => eintrag.slug === lektion.practiceSchema?.slug);
  // Nach dem Anlegen des Fortschritts oben gelesen – sonst fehlte er beim ersten Besuch.
  const stand = await ladeLektionsstand(user.id, lektion.id);
  const lernziele = Array.isArray(lektion.objectives) ? (lektion.objectives as string[]) : [];

  /*
   * Was an den Browser geht - und was ausdrücklich nicht.
   *
   * Die Nutzlast einer Aufgabe enthält neben den Optionen auch `richtig` und
   * `aufloesung`. Beides bleibt auf dem Server; die Ansicht baut
   * `baueAufgabenAnsicht` Feld für Feld, mit der Anzeigereihenfolge der
   * Optionen für diese Person.
   */
  const aufgaben = lektion.exercises.flatMap((aufgabe): AufgabenAnsicht[] => {
    const ansicht = baueAufgabenAnsicht(aufgabe, user.id);
    return ansicht ? [ansicht] : [];
  });

  return (
    <Lektionsbuehne
      lektion={{
        slug: lektion.slug,
        titel: lektion.title,
        leitfrage: lektion.leadingQuestion,
        minuten: lektion.estimatedMinutes,
        lernziele,
        modul: {
          slug: lektion.module.slug,
          titel: lektion.module.title,
          order: lektion.module.order,
        },
      }}
      text={<Lektionstext text={lektion.body} />}
      tabellen={
        datensatz ? (
          <SchemaExplorer datensatz={datensatz} />
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Zu dieser Lektion gehört kein Übungsdatensatz.
          </p>
        )
      }
      aufgaben={aufgaben}
      datensatz={datensatz}
      anfangsstand={stand}
    />
  );
}
