'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth/session';
import { istLernziel } from '@/domain/path/lernziel';
import { setzeLernziel } from '@/server/services/path-service';
import { protokolliereAktion } from '@/server/observability/aktion';

/**
 * Ändert das Lernziel auf der Pfadseite.
 *
 * Die Kennung des Kontos kommt aus der Sitzung, nie aus der Eingabe. Ein
 * unbekannter Wert wird ignoriert statt gespeichert: Die Auswahl im
 * Formular kennt nur gültige Ziele, alles andere kam nicht von dort.
 */
export async function aendereLernziel(formData: FormData): Promise<void> {
  return protokolliereAktion('path.change_goal', async () => {
    const user = await requireUser();
    const ziel = formData.get('learningGoal');
    if (!istLernziel(ziel)) return;
    await setzeLernziel(user.id, ziel);
    revalidatePath('/pfad');
  });
}
