'use server';

import { z } from 'zod';
import { getCurrentUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { protokolliereAktion } from '@/server/observability/aktion';

const darstellungSchema = z
  .object({ theme: z.enum(['system', 'light', 'dark']), reduceMotion: z.boolean() })
  .partial();

/**
 * Hält Farbschema und Bewegungsreduktion am Konto fest, damit sie auf jedem
 * Gerät gelten. Aufgerufen vom Knopf im Kopf und von der Schnellsuche.
 */
export async function speichereDarstellung(daten: unknown): Promise<{ ok: boolean }> {
  return protokolliereAktion('appearance.save', async () => {
    const user = await getCurrentUser();
    const geprueft = darstellungSchema.safeParse(daten);
    if (!user || !geprueft.success) return { ok: false };
    await prisma.user.update({ where: { id: user.id }, data: geprueft.data });
    return { ok: true };
  });
}
