'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { ModellName } from '@/domain/lektion/modelle';

/**
 * Jedes Modell liegt in einem eigenen Paket: Eine Lektion lädt nur das, was
 * sie zeigt. Die Aufteilung gelingt nur von einer Client-Komponente aus, darum
 * dieser kleine Umweg (Next-Leitfaden „Lazy Loading“).
 */
const MODELLE: Record<ModellName, ComponentType> = {
  fehlersuche: dynamic(() => import('./fehlersuche-modell').then((m) => m.FehlersucheModell)),
  tische: dynamic(() => import('./tische-modell').then((m) => m.TischeModell)),
  treppe: dynamic(() => import('./treppe-modell').then((m) => m.TreppeModell)),
  drehtuer: dynamic(() => import('./drehtuer-modell').then((m) => m.DrehtuerModell)),
  schliessfaecher: dynamic(() =>
    import('./schliessfaecher-modell').then((m) => m.SchliessfaecherModell),
  ),
  gaesteliste: dynamic(() => import('./gaesteliste-modell').then((m) => m.GaestelisteModell)),
  automat: dynamic(() => import('./automat-modell').then((m) => m.AutomatModell)),
  netz: dynamic(() => import('./netz-modell').then((m) => m.NetzModell)),
};

export function KleinesModell({ name }: { name: ModellName }): React.ReactElement {
  const Modell = MODELLE[name];
  return <Modell />;
}
