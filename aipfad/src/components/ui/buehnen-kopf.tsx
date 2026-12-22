import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { ModulZeichen } from '@/components/ui/modul-zeichen';
import { modulStil } from '@/domain/design/themenfelder';

/**
 * Kopf einer Lernseite in der Farbe des Themenfelds: Modulzeichen, Modul,
 * Überschrift und darunter Platz für die Schrittleiste oder Eckdaten.
 *
 * Lektion und Lab tragen denselben Kopf. Man sieht auf einen Blick, wo man im
 * Kurs ist, und kommt über den Modulnamen zurück in die Bibliothek.
 */
export function BuehnenKopf({
  modul,
  titel,
  children,
}: {
  modul: { slug: string; title: string };
  titel: string;
  children?: ReactNode;
}): ReactNode {
  return (
    <div
      style={modulStil(modul.slug) as CSSProperties}
      className="border-b border-[var(--border)] bg-[var(--akzent-weich)]"
    >
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex items-center gap-4">
          <ModulZeichen modul={modul.slug} />
          <div className="min-w-0">
            <Link
              href={`/lernen#modul-${modul.slug}`}
              className="text-sm font-semibold text-[var(--akzent)] underline-offset-4 hover:underline"
            >
              {modul.title}
            </Link>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-balance hyphens-auto sm:text-3xl">
              {titel}
            </h1>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
