import { z } from 'zod';
import {
  exerciseSchema,
  validateExercise,
  type ContentIssue,
  type CourseContent,
  type ExerciseDraft,
} from '@/domain/content/schema';
import type { LernZustand } from '@/lib/learning-stage';

/**
 * Aufträge aus dem Betrieb (docs/LERNERLEBNIS.md, Etappe 4).
 *
 * Eine Lektion übt einen Begriff, ein Auftrag braucht mehrere davon zugleich:
 * Seine Ziele stammen aus mindestens drei Modulen. Jedes erledigte Ziel legt
 * ein Stück auf den Tisch, und alle zusammen sind das Ergebnis.
 *
 * Die Ziele sind gewöhnliche Aufgaben ohne Lektion. Bewertung, Hinweise,
 * Kompetenz und Wiederholung laufen deshalb denselben Weg wie überall. Dass
 * ein Ziel erreicht ist, hält ein `MilestoneAward` fest: Versuche verfallen
 * nach einem Jahr, ein erledigter Auftrag nicht.
 *
 * Reine Daten und Funktionen, ohne Datenbank und ohne Oberfläche.
 */

const slug = z.string().regex(/^[a-z0-9-]+$/);

export const auftragsZielSchema = z.object({
  slug,
  /** Das Ziel auf dem Zettel, in Worten, die man abhaken kann. */
  ziel: z.string().min(10).max(90),
  /** Lektion, in der das Nötige steht. */
  lektion: slug,
  aufgabe: exerciseSchema,
  /** Was danach auf dem Tisch liegt. */
  stueck: z.object({ titel: z.string().min(3), text: z.string().min(20) }),
});

export const auftragSchema = z.object({
  slug,
  titel: z.string().min(5).max(60),
  von: z.enum(['chefin', 'storz', 'renner', 'hoff', 'denk']),
  /** Ein Satz für die Übersicht. */
  kurz: z.string().min(20).max(160),
  nachricht: z.string().min(80).max(420),
  minuten: z.number().int().min(5).max(40),
  ergebnis: z.object({ titel: z.string().min(5), text: z.string().min(20) }),
  ziele: z.array(auftragsZielSchema).min(3).max(6),
});

export type Auftrag = z.infer<typeof auftragSchema>;
export type AuftragsZiel = z.infer<typeof auftragsZielSchema>;

/** Autorensicht: Die Lage steht einmal am Auftrag und gilt für alle Ziele. */
export interface AuftragsEntwurf extends Omit<z.input<typeof auftragSchema>, 'ziele'> {
  /** Steht über jeder Aufgabe, damit sie auch beim Wiederholen allein verständlich ist. */
  lage: string;
  ziele: (Omit<z.input<typeof auftragsZielSchema>, 'aufgabe'> & {
    aufgabe: Omit<ExerciseDraft, 'type' | 'transferContext' | 'difficulty' | 'scaffoldLevel'>;
  })[];
}

/** Ein Ziel ist immer ein Transfer: Bekanntes in einer neuen Lage anwenden. */
export function auftragAusEntwurf({ lage, ziele, ...auftrag }: AuftragsEntwurf): Auftrag {
  return auftragSchema.parse({
    ...auftrag,
    ziele: ziele.map((ziel) => ({
      ...ziel,
      aufgabe: {
        ...ziel.aufgabe,
        type: 'TRANSFER',
        transferContext: lage,
        difficulty: 3,
        scaffoldLevel: 5,
      },
    })),
  });
}

// --- Was dauerhaft festgehalten wird ---------------------------------------

export function auftragSchluessel(auftrag: string): string {
  return `auftrag:${auftrag}`;
}

export function zielSchluessel(auftrag: string, ziel: string): string {
  return `auftrag:${auftrag}:${ziel}`;
}

/** Zu welchem Ziel eine Aufgabe gehört, oder `null` bei einer Lektionsaufgabe. */
export function zielVonAufgabe(
  auftraege: readonly Auftrag[],
  aufgabe: string,
): { auftrag: Auftrag; ziel: AuftragsZiel } | null {
  for (const auftrag of auftraege) {
    const ziel = auftrag.ziele.find((z) => z.aufgabe.slug === aufgabe);
    if (ziel) return { auftrag, ziel };
  }
  return null;
}

export interface AuftragsStand {
  ziele: { slug: string; erledigt: boolean }[];
  erledigt: number;
  gesamt: number;
  zustand: LernZustand;
}

/**
 * Stand eines Auftrags aus den vergebenen Schlüsseln. Ein fertiger Auftrag
 * bleibt fertig, auch wenn später ein Ziel dazukommt.
 */
export function auftragsStand(auftrag: Auftrag, vergeben: ReadonlySet<string>): AuftragsStand {
  const ziele = auftrag.ziele.map(({ slug: ziel }) => ({
    slug: ziel,
    erledigt: vergeben.has(zielSchluessel(auftrag.slug, ziel)),
  }));
  const erledigt = ziele.filter((ziel) => ziel.erledigt).length;
  const fertig = vergeben.has(auftragSchluessel(auftrag.slug)) || erledigt === ziele.length;
  return {
    ziele,
    erledigt,
    gesamt: ziele.length,
    zustand: fertig ? 'fertig' : erledigt > 0 ? 'begonnen' : 'offen',
  };
}

// --- Prüfung der Inhalte ----------------------------------------------------

/**
 * Prüft Aufträge gegen Kurs und Begriffe. Seed, `npm run content:validate` und
 * die Unit-Tests benutzen dieselbe Funktion.
 */
export function validateAuftraege(input: {
  auftraege: readonly Auftrag[];
  course: CourseContent;
  conceptSlugs: Set<string>;
}): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const fehler = (where: string, message: string): void => {
    issues.push({ severity: 'error', where, message });
  };
  const lektionen = new Map(
    input.course.modules.flatMap((modul) =>
      modul.lessons.map((lektion) => [lektion.slug, lektion] as const),
    ),
  );
  const aufgaben = new Set([...lektionen.values()].flatMap((l) => l.exercises.map((e) => e.slug)));
  const auftraege = new Set<string>();

  for (const auftrag of input.auftraege) {
    const where = `auftrag:${auftrag.slug}`;
    if (auftraege.has(auftrag.slug)) fehler(where, 'Doppelter Auftrags-Slug.');
    auftraege.add(auftrag.slug);

    const ziele = new Set<string>();
    for (const ziel of auftrag.ziele) {
      const ort = `${where}:${ziel.slug}`;
      if (ziele.has(ziel.slug)) fehler(ort, 'Doppelter Ziel-Slug.');
      ziele.add(ziel.slug);

      const lektion = lektionen.get(ziel.lektion);
      if (!lektion) fehler(ort, `Lektion "${ziel.lektion}" existiert nicht.`);
      else {
        const gelehrt = [...lektion.primaryConceptSlugs, ...lektion.supportingConceptSlugs];
        for (const begriff of ziel.aufgabe.conceptSlugs)
          if (!gelehrt.includes(begriff))
            fehler(ort, `Begriff "${begriff}" kommt in Lektion "${ziel.lektion}" nicht vor.`);
      }

      if (aufgaben.has(ziel.aufgabe.slug))
        fehler(ort, `Aufgaben-Slug "${ziel.aufgabe.slug}" ist schon vergeben.`);
      aufgaben.add(ziel.aufgabe.slug);
      validateExercise(ziel.aufgabe, {
        where: `exercise:${ziel.aufgabe.slug}`,
        conceptSlugs: input.conceptSlugs,
        issues,
      });
    }
  }
  return issues;
}
