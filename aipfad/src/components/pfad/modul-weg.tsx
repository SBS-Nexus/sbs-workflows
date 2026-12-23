import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/icon';
import { ModulZeichen, type ZeichenZustand } from '@/components/ui/modul-zeichen';
import { Badge } from '@/components/ui/primitives';
import { modulStil } from '@/domain/design/themenfelder';

/** Ein Modul, wie der Pfad es zeigt: mit dem Stand der angemeldeten Person. */
export interface WegModul {
  id: string;
  slug: string;
  title: string;
  summary: string;
  lessons: {
    id: string;
    slug: string;
    title: string;
    estimatedMinutes: number;
    progress: { state: string }[];
  }[];
}

export function modulZustand(modul: { lessons: { progress: { state: string }[] }[] }): {
  fertig: number;
  gesamt: number;
  zustand: ZeichenZustand;
} {
  const fertig = modul.lessons.filter((l) => l.progress[0]?.state === 'COMPLETED').length;
  const gesamt = modul.lessons.length;
  const begonnen = modul.lessons.some((l) => l.progress.length > 0);
  return {
    fertig,
    gesamt,
    zustand: gesamt > 0 && fertig === gesamt ? 'fertig' : begonnen ? 'begonnen' : 'offen',
  };
}

/**
 * Module als Weg von Zeichen zu Zeichen. Offen ist nur das Modul, an dem man
 * gerade arbeitet; alle anderen zeigen ihren Stand in einer Zeile und klappen
 * auf Wunsch auf. So passt ein Pfad mit 23 Modulen auf wenige Bildschirme.
 */
export function ModulWeg({
  module,
  aktuell,
  verbunden = true,
}: {
  module: readonly WegModul[];
  /** Kennung des Moduls, das offen stehen soll. */
  aktuell?: string;
  /** Linie von Zeichen zu Zeichen. Nur, wo die Reihenfolge etwas bedeutet. */
  verbunden?: boolean;
}): React.ReactElement {
  return (
    <ol className="modulweg space-y-2" data-verbunden={verbunden}>
      {module.map((modul) => {
        const { fertig, gesamt, zustand } = modulZustand(modul);
        const minuten = modul.lessons.reduce((summe, l) => summe + l.estimatedMinutes, 0);
        return (
          <li key={modul.id} data-zustand={zustand} style={modulStil(modul.slug) as CSSProperties}>
            <details open={modul.slug === aktuell} className="klappe">
              <summary className="klappe-kopf rounded-[var(--radius-md)] p-3 hover:bg-[var(--bg-sunken)]">
                <ModulZeichen modul={modul.slug} zustand={zustand} />
                <h3 className="text-lg font-semibold leading-snug tracking-tight">{modul.title}</h3>
                <span className="mt-0.5 block text-sm text-[var(--fg-muted)]">
                  {zustand === 'fertig'
                    ? `Fertig · ${gesamt} Lektionen`
                    : `${fertig} von ${gesamt} Lektionen · etwa ${minuten} Min.`}
                </span>
                <Icon
                  name="chevronDown"
                  size={20}
                  className="klappe-pfeil shrink-0 text-[var(--fg-muted)]"
                />
              </summary>
              <div className="pb-4 pl-3 pr-1 sm:pl-[5.25rem]">
                <p className="px-3 text-sm text-[var(--fg-muted)]">{modul.summary}</p>
                <ul className="mt-2">
                  {modul.lessons.map((lesson) => {
                    const state = lesson.progress[0]?.state;
                    return (
                      <li key={lesson.id}>
                        <Link
                          href={`/lektion/${lesson.slug}/1`}
                          prefetch={false}
                          className="lektionszeile"
                        >
                          <span className="min-w-0 font-medium">{lesson.title}</span>
                          <span className="shrink-0">
                            <Badge
                              tone={
                                state === 'COMPLETED'
                                  ? 'success'
                                  : state === 'IN_PROGRESS'
                                    ? 'in-progress'
                                    : 'neutral'
                              }
                            >
                              {state === 'COMPLETED'
                                ? 'Abgeschlossen'
                                : state === 'IN_PROGRESS'
                                  ? 'Begonnen'
                                  : 'Offen'}
                            </Badge>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
