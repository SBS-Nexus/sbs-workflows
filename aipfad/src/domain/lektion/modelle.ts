/**
 * Rechenteil der kleinen Modelle, die direkt in einer Lektion stehen.
 *
 * Ein Modell gibt es nur dort, wo ein Regler mehr erklärt als ein Absatz
 * (docs/LERNERLEBNIS.md, Etappe 2). Es wird nicht bewertet und nicht
 * gespeichert. Gerechnet wird mit denselben Funktionen wie in den Labs, damit
 * Lektion und Lab nie zwei verschiedene Antworten geben.
 */

import {
  fuehreBranchBefehlAus,
  mergeArt,
  type BranchZustand,
  type MergeArt,
} from '@/domain/git/branches';
import { chunkeDokument, type Chunk } from '@/domain/rag/chunking';
import { precisionUndRecall, topK, type Guete } from '@/domain/retrieval/ranking';
import { kosinusAehnlichkeit } from '@/domain/retrieval/vektor';

/** Welche Lektion welches Modell zeigt. */
export const MODELL_VON_LEKTION = {
  'training-inferenz-und-kontext': 'kontextfenster',
  'die-drei-orte': 'drei-orte',
  'branches-verstehen': 'zeiger',
  'merge-verstehen': 'merge',
  'aehnlichkeit-berechnen': 'pfeile',
  'retrieval-beurteilen': 'treffer',
  'von-dokumenten-zu-chunks': 'chunks',
} as const;

export type ModellName = (typeof MODELL_VON_LEKTION)[keyof typeof MODELL_VON_LEKTION];

export function modellVonLektion(slug: string): ModellName | null {
  return Object.hasOwn(MODELL_VON_LEKTION, slug)
    ? MODELL_VON_LEKTION[slug as keyof typeof MODELL_VON_LEKTION]
    : null;
}

// ---------------------------------------------------------------------------
// Kontextfenster: Was liegt noch auf dem Schreibtisch?
// ---------------------------------------------------------------------------

export interface GespraechsNachricht {
  von: 'Du' | 'KI';
  text: string;
  tokens: number;
}

export const GESPRAECH: readonly GespraechsNachricht[] = [
  { von: 'Du', text: 'Antworte bitte immer kurz.', tokens: 20 },
  { von: 'KI', text: 'Gern, ich fasse mich kurz.', tokens: 10 },
  { von: 'Du', text: 'Hilf mir, ein Fest zu planen.', tokens: 30 },
  { von: 'KI', text: 'Wie viele Gäste kommen?', tokens: 20 },
  { von: 'Du', text: 'Vierzig, davon zehn Kinder.', tokens: 25 },
  { von: 'KI', text: 'Drinnen oder draußen?', tokens: 15 },
  { von: 'Du', text: 'Draußen, mit einem Zelt.', tokens: 30 },
  { von: 'KI', text: 'Dann zuerst das Zelt buchen.', tokens: 20 },
];

/**
 * Wie viele der ältesten Nachrichten nicht mehr hineinpassen. Gezählt wird von
 * der neuesten Nachricht rückwärts, so wie im Lab zum Kontextfenster.
 */
export function herausgefallen(tokens: readonly number[], fenster: number): number {
  let belegt = 0;
  for (let i = tokens.length - 1; i >= 0; i--) {
    belegt += tokens[i]!;
    if (belegt > fenster) return i + 1;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Drei Orte: Welche Fassung liegt wo?
// ---------------------------------------------------------------------------

/** Nummer der Fassung an jedem der drei Orte. */
export interface DreiOrte {
  arbeitsverzeichnis: number;
  stagingArea: number;
  repository: number;
}

export const DREI_ORTE_START: DreiOrte = { arbeitsverzeichnis: 1, stagingArea: 1, repository: 1 };

export type DreiOrteSchritt = 'aendern' | 'add' | 'commit';

export function dreiOrteSchritt(orte: DreiOrte, schritt: DreiOrteSchritt): DreiOrte {
  switch (schritt) {
    case 'aendern':
      return { ...orte, arbeitsverzeichnis: orte.arbeitsverzeichnis + 1 };
    case 'add':
      return { ...orte, stagingArea: orte.arbeitsverzeichnis };
    case 'commit':
      return { ...orte, repository: orte.stagingArea };
  }
}

export function dreiOrteUrteil(orte: DreiOrte): string {
  const { arbeitsverzeichnis: a, stagingArea: s, repository: r } = orte;
  if (a === s && s === r) return 'Alle drei Orte sind gleich. Es gibt nichts zu tun.';
  if (s === r) {
    return `Fassung ${a} liegt nur im Arbeitsverzeichnis. Ein Commit nähme sie noch nicht mit.`;
  }
  if (a === s) return `Fassung ${s} ist vorgemerkt. Der nächste Commit nimmt sie mit.`;
  return `Vorgemerkt ist Fassung ${s}, du arbeitest aber schon an Fassung ${a}. Ein Commit nimmt nur Fassung ${s} mit.`;
}

// ---------------------------------------------------------------------------
// Branches und Merge: Wer zeigt wohin?
// ---------------------------------------------------------------------------

export const ZEIGER_START: BranchZustand = {
  commits: [
    { id: 'c01', nachricht: 'Erster Commit', eltern: [] },
    { id: 'c02', nachricht: 'Startseite', eltern: ['c01'] },
  ],
  branches: { main: 'c02', feature: 'c02' },
  aktuellerBranch: 'main',
};

/** Mehr passt nicht in die Zeichnung, ohne dass sie seitlich läuft. */
export const ZEIGER_COMMITS_HOECHSTENS = 5;

export function zeigerCommit(zustand: BranchZustand): BranchZustand {
  return fuehreBranchBefehlAus(zustand, 'git commit -m "Weiter"').zustand;
}

export function zeigerWechsel(zustand: BranchZustand): BranchZustand {
  const ziel = zustand.aktuellerBranch === 'main' ? 'feature' : 'main';
  return fuehreBranchBefehlAus(zustand, `git switch ${ziel}`).zustand;
}

export interface MergeVorschau {
  vorher: BranchZustand;
  nachher: BranchZustand;
  art: MergeArt;
}

/** Baut beide Linien nach Anzahl der Commits auf und führt sie zusammen. */
export function mergeVorschau(aufMain: number, aufFeature: number): MergeVorschau {
  let zustand: BranchZustand = {
    commits: [{ id: 'c01', nachricht: 'Erster Commit', eltern: [] }],
    branches: { main: 'c01', feature: 'c01' },
    aktuellerBranch: 'feature',
  };
  for (let i = 0; i < aufFeature; i++) zustand = zeigerCommit(zustand);
  zustand = zeigerWechsel(zustand);
  for (let i = 0; i < aufMain; i++) zustand = zeigerCommit(zustand);
  return {
    vorher: zustand,
    nachher: fuehreBranchBefehlAus(zustand, 'git merge feature').zustand,
    art: mergeArt(zustand, zustand.branches.main!, zustand.branches.feature!),
  };
}

// ---------------------------------------------------------------------------
// Zwei Pfeile: Was sagt der Winkel?
// ---------------------------------------------------------------------------

/** Kosinusähnlichkeit eines waagerechten Pfeils mit einem gedrehten. */
export function pfeilAehnlichkeit(winkel: number, laenge: number): number {
  const bogen = (winkel * Math.PI) / 180;
  const wert = kosinusAehnlichkeit([1, 0], [laenge * Math.cos(bogen), laenge * Math.sin(bogen)]);
  // Auf zwei Stellen gerundet und ohne „−0“.
  return Math.round(wert * 100) / 100 + 0;
}

export function pfeilUrteil(winkel: number): string {
  if (winkel === 0)
    return 'Beide Pfeile zeigen genau in dieselbe Richtung. Ähnlicher geht es nicht.';
  if (winkel < 90) return 'Je kleiner der Winkel, desto näher liegt der Wert an 1.';
  if (winkel === 90) return 'Rechter Winkel: Die Richtungen haben nichts gemeinsam.';
  if (winkel < 180) return 'Jetzt zeigen die Pfeile auseinander. Der Wert ist negativ.';
  return 'Die Pfeile zeigen genau entgegengesetzt. Kleiner wird der Wert nicht.';
}

export function kommazahl(wert: number, stellen: number): string {
  return wert.toFixed(stellen).replace('.', ',').replace('-', '−');
}

// ---------------------------------------------------------------------------
// Trefferliste: Was ändert k?
// ---------------------------------------------------------------------------

export const TREFFERLISTE: readonly { titel: string; passt: boolean }[] = [
  { titel: 'Urlaub beantragen', passt: true },
  { titel: 'Resturlaub übertragen', passt: true },
  { titel: 'Urlaubsfotos im Flur', passt: false },
  { titel: 'Sonderurlaub bei Umzug', passt: true },
  { titel: 'Rückblick Teamausflug', passt: false },
  { titel: 'Reisekosten abrechnen', passt: false },
  { titel: 'Vertretung im Urlaub', passt: true },
  { titel: 'Kantine im August', passt: false },
];

export function trefferGuete(k: number): Guete {
  return precisionUndRecall(
    topK(TREFFERLISTE, k).treffer.map((t) => t.titel),
    TREFFERLISTE.filter((t) => t.passt).map((t) => t.titel),
  );
}

export function trefferUrteil(guete: Guete): string {
  const sauber = guete.precision === 1;
  const vollstaendig = guete.recall === 1;
  if (sauber && !vollstaendig) return 'Alles in der Liste passt. Dafür fehlt noch etwas.';
  if (vollstaendig)
    return 'Jetzt ist alles Passende dabei. Dafür steht auch Unpassendes in der Liste.';
  return 'Etwas Unpassendes ist dabei, und etwas Passendes fehlt noch.';
}

// ---------------------------------------------------------------------------
// Chunks: Was bleibt zusammen?
// ---------------------------------------------------------------------------

export const CHUNK_SAETZE: readonly string[] = [
  'Homeoffice beantragst du im Portal.',
  'Erlaubt sind zwei Tage pro Woche.',
  'In der Probezeit gilt das nicht.',
  'Frag dann deine Teamleitung.',
  'Den Bildschirm stellt die Firma.',
  'Den Stuhl bringst du selbst mit.',
];

/** Regel und Ausnahme, 0-basiert. Getrennt führt die Regel in die Irre. */
export const CHUNK_PAAR = { regel: 1, ausnahme: 2 } as const;

export function chunkVorschau(saetzeProChunk: number, overlap: number): Chunk[] {
  return chunkeDokument(
    { id: 'homeoffice', saetze: CHUNK_SAETZE.map((text) => ({ text, vektor: [1] })) },
    { id: 'modell', saetzeProChunk, overlap },
  );
}

/** Nummer des ersten Chunks (ab 1), der Regel und Ausnahme enthält. */
export function chunkMitPaar(chunks: readonly Chunk[]): number | null {
  const i = chunks.findIndex((c) => c.von <= CHUNK_PAAR.regel && c.bis >= CHUNK_PAAR.ausnahme);
  return i === -1 ? null : i + 1;
}
