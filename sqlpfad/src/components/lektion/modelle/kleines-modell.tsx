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
  'drei-antworten': dynamic(() =>
    import('./drei-antworten-modell').then((m) => m.DreiAntwortenModell),
  ),
  reihenfolge: dynamic(() => import('./reihenfolge-modell').then((m) => m.ReihenfolgeModell)),
  join: dynamic(() => import('./join-modell').then((m) => m.JoinModell)),
  transaktion: dynamic(() => import('./transaktion-modell').then((m) => m.TransaktionModell)),
  kalender: dynamic(() => import('./kalender-modell').then((m) => m.KalenderModell)),
  mengen: dynamic(() => import('./mengen-modell').then((m) => m.MengenModell)),
  fenster: dynamic(() => import('./fenster-modell').then((m) => m.FensterModell)),
  register: dynamic(() => import('./register-modell').then((m) => m.RegisterModell)),
};

export function KleinesModell({ name }: { name: ModellName }): React.ReactElement {
  const Modell = MODELLE[name];
  return <Modell />;
}
