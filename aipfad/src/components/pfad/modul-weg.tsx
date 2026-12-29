import { ModulWeg } from '@/components/lernbuehne/modul-weg';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { modulStil } from '@/domain/design/themenfelder';
import { lernZustand, type LernZustand } from '@/lib/learning-stage';

/** Ein Modul, wie die Datenbank es liefert: mit dem Stand der angemeldeten Person. */
export interface PfadModul {
  slug: string;
  title: string;
  summary: string;
  lessons: {
    slug: string;
    title: string;
    estimatedMinutes: number;
    progress: { state: string }[];
  }[];
}

export function lektionsStand(lektion: { progress: { state: string }[] }): {
  zustand: LernZustand;
} {
  return { zustand: lernZustand(lektion.progress[0]?.state) };
}

/** Der gemeinsame Weg durch die Module mit den Farben und Zeichen von AIPfad. */
export function PfadWeg({
  module,
  aktuell,
  verbunden,
}: {
  module: readonly PfadModul[];
  aktuell?: string;
  verbunden?: boolean;
}): React.ReactElement {
  return (
    <ModulWeg
      aktuell={aktuell}
      verbunden={verbunden}
      zeichen={(slug, zustand) => <ModulZeichen modul={slug} zustand={zustand} />}
      module={module.map((modul) => ({
        slug: modul.slug,
        titel: modul.title,
        text: modul.summary,
        stil: modulStil(modul.slug),
        lektionen: modul.lessons.map((lektion) => ({
          slug: lektion.slug,
          titel: lektion.title,
          href: `/lektion/${lektion.slug}/1`,
          minuten: lektion.estimatedMinutes,
          ...lektionsStand(lektion),
        })),
      }))}
    />
  );
}
