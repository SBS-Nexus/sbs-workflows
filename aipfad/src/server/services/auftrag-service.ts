import 'server-only';
import { AUFTRAEGE } from '@/content/auftraege';
import {
  auftragSchluessel,
  auftragsStand,
  zielSchluessel,
  zielVonAufgabe,
  type Auftrag,
  type AuftragsStand,
} from '@/domain/auftraege/auftrag';
import type { Prisma } from '@/generated/prisma/client';
import { passenderAuftrag } from '@/lib/betrieb';
import { lernZustand, type LernZustand } from '@/lib/learning-stage';
import { veroeffentlichteLektion } from '@/server/content/publication';
import { prisma } from '@/server/db/prisma';

/**
 * Aufträge aus dem Betrieb: Stand lesen und erreichte Ziele festhalten.
 *
 * Was ein Auftrag enthält, steht in `src/content/auftraege`. In der Datenbank
 * liegen die Aufgaben dazu (ohne Lektion) und je erreichtem Ziel ein
 * `MilestoneAward`. Der wird einmal vergeben und nie entzogen.
 */

/** Alle Schlüssel `auftrag:…`, die diese Person schon hat. */
export async function vergebeneAuftragsSchluessel(userId: string): Promise<Set<string>> {
  const vergeben = await prisma.milestoneAward.findMany({
    where: { userId, key: { startsWith: 'auftrag:' } },
    select: { key: true },
  });
  return new Set(vergeben.map(({ key }) => key));
}

/**
 * Hält ein erreichtes Ziel fest, wenn die bestandene Aufgabe zu einem Auftrag
 * gehört. Läuft in der Transaktion des Versuchs und darf wiederholt werden.
 */
export async function vermerkeAuftragsziel(
  tx: Prisma.TransactionClient,
  userId: string,
  aufgabe: string,
): Promise<void> {
  const treffer = zielVonAufgabe(AUFTRAEGE, aufgabe);
  if (!treffer) return;
  const { auftrag, ziel } = treffer;
  const vergib = (key: string): Promise<unknown> =>
    tx.milestoneAward.upsert({
      where: { userId_key: { userId, key } },
      create: { userId, key },
      update: {},
    });

  await vergib(zielSchluessel(auftrag.slug, ziel.slug));
  const erreicht = await tx.milestoneAward.count({
    where: {
      userId,
      key: { in: auftrag.ziele.map((z) => zielSchluessel(auftrag.slug, z.slug)) },
    },
  });
  if (erreicht === auftrag.ziele.length) await vergib(auftragSchluessel(auftrag.slug));
}

export interface AuftragsLektion {
  slug: string;
  titel: string;
  minuten: number;
  modul: { slug: string; titel: string };
  zustand: LernZustand;
}

export interface AuftragMitStand {
  auftrag: Auftrag;
  stand: AuftragsStand;
  /** Lektion je Ziel. Fehlt, wenn die Redaktion sie zurückgezogen hat. */
  lektionen: (AuftragsLektion | undefined)[];
}

/** Alle Aufträge in Kursreihenfolge, dazu der eine, der jetzt am besten passt. */
export async function auftraegeMitStand(
  userId: string,
): Promise<{ auftraege: AuftragMitStand[]; passend: string | null }> {
  const [vergeben, lektionen] = await Promise.all([
    vergebeneAuftragsSchluessel(userId),
    prisma.lesson.findMany({
      where: {
        slug: { in: AUFTRAEGE.flatMap((auftrag) => auftrag.ziele.map((z) => z.lektion)) },
        ...veroeffentlichteLektion,
      },
      select: {
        slug: true,
        title: true,
        estimatedMinutes: true,
        module: { select: { slug: true, title: true } },
        progress: { where: { userId }, select: { state: true } },
      },
    }),
  ]);
  const lektionVon = new Map(
    lektionen.map((lektion): [string, AuftragsLektion] => [
      lektion.slug,
      {
        slug: lektion.slug,
        titel: lektion.title,
        minuten: lektion.estimatedMinutes,
        modul: { slug: lektion.module.slug, titel: lektion.module.title },
        zustand: lernZustand(lektion.progress[0]?.state),
      },
    ]),
  );

  const auftraege = AUFTRAEGE.map((auftrag) => ({
    auftrag,
    stand: auftragsStand(auftrag, vergeben),
    lektionen: auftrag.ziele.map((ziel) => lektionVon.get(ziel.lektion)),
  }));
  const passend = passenderAuftrag(
    auftraege.map((eintrag) => ({
      slug: eintrag.auftrag.slug,
      zustand: eintrag.stand.zustand,
      bekannt: eintrag.lektionen.filter((lektion) => lektion?.zustand === 'fertig').length,
      gesamt: eintrag.stand.gesamt,
    })),
  );
  return { auftraege, passend };
}

/** Der Auftrag, in dem diese Lektion gebraucht wird und der noch offen ist. */
export async function auftragZurLektion(
  userId: string,
  lektion: string,
): Promise<{ auftrag: Auftrag; stand: AuftragsStand } | null> {
  const auftrag = AUFTRAEGE.find((a) => a.ziele.some((ziel) => ziel.lektion === lektion));
  if (!auftrag) return null;
  const stand = auftragsStand(auftrag, await vergebeneAuftragsSchluessel(userId));
  return stand.zustand === 'fertig' ? null : { auftrag, stand };
}

export function auftragMitSlug(slug: string): Auftrag | null {
  return AUFTRAEGE.find((auftrag) => auftrag.slug === slug) ?? null;
}
