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
  kontextfenster: dynamic(() =>
    import('./kontextfenster-modell').then((m) => m.KontextfensterModell),
  ),
  'drei-orte': dynamic(() => import('./drei-orte-modell').then((m) => m.DreiOrteModell)),
  zeiger: dynamic(() => import('./zeiger-modell').then((m) => m.ZeigerModell)),
  merge: dynamic(() => import('./merge-modell').then((m) => m.MergeModell)),
  pfeile: dynamic(() => import('./pfeile-modell').then((m) => m.PfeileModell)),
  treffer: dynamic(() => import('./treffer-modell').then((m) => m.TrefferModell)),
  chunks: dynamic(() => import('./chunk-modell').then((m) => m.ChunkModell)),
};

export function KleinesModell({ name }: { name: ModellName }): React.ReactElement {
  const Modell = MODELLE[name];
  return <Modell />;
}
