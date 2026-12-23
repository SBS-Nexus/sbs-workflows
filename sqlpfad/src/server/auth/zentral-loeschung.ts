import 'server-only';
import { prisma } from '@/server/db/prisma';
import { neueAnfrageId, protokoll } from '@/server/auth/zentral-protokoll';
import { sendeFehler } from '@/server/fehlerbericht/fehlerbericht-server';

/**
 * Was mit dem Lernstand geschieht, wenn das gemeinsame Konto gelöscht wird
 * (E05B, aipfad/docs/ENTERPRISE-ROADMAP.md, entschieden am 14.12.2026):
 *
 *  1. Das Ereignis `user.removed` beendet alle Sitzungen, ersetzt Name und
 *     Adresse und merkt die Person vor (`kontoEntferntAm`). Kommt es nicht an,
 *     holt der Abgleich des Hubs es nach (`/auth/konto-abgleich`).
 *  2. Nach 14 Tagen wird sie samt Lernstand gelöscht. Das ist noch NICHT
 *     gebaut: `loeschlaufTrocken` zählt nur. Gelöscht wird erst, wenn eine
 *     Wiederherstellung aus der Sicherung belegt ist (E10b), und nur mit
 *     ausdrücklicher Freigabe.
 *
 * Die Rücknahme steht in `zentral-konto.ts`: Meldet sich die Person mit
 * derselben Kennung wieder an, gibt es ihr Konto noch.
 */

/** Das Ereignis von ZITADEL, nach dem eine Person vorgemerkt wird. */
export const KONTO_GELOESCHT = 'user.removed';

export const LOESCHFRIST_TAGE = 14;

/**
 * Mehr gelöschte Konten nimmt die App vom Abgleich nicht auf einmal an. Der Hub
 * hält sich an dieselbe Grenze (`HOECHSTENS_FEHLEND`); die App prüft sie selbst,
 * damit ein Fehler dort nicht alle Konten hier trifft.
 */
export const HOECHSTENS_JE_ABGLEICH = 5;

const PLATZHALTER_NAME = 'Gelöschtes Konto';

/**
 * `.invalid` ist für solche Zwecke reserviert (RFC 2606): Dorthin geht nie
 * eine Mail, und niemand kann sich mit so einer Adresse registrieren. Die
 * interne Kennung hält sie eindeutig, ohne etwas über die Person zu sagen.
 */
const platzhalterAdresse = (userId: string) => `geloescht-${userId}@konto.invalid`;

/**
 * Merkt die Person vor und beendet alle ihre Sitzungen, in einer Transaktion.
 * Die alte Adresse ist danach frei: Wer sich neu registriert, wird nicht mehr
 * mit `adresse-vergeben` abgewiesen. Kommt das Ereignis zweimal, bleibt der
 * erste Zeitpunkt stehen, sonst begänne die Frist von vorn.
 */
export async function kontoVormerken(
  sub: string,
  jetzt: Date = new Date(),
): Promise<{ sitzungen: number; vorgemerkt: boolean }> {
  return prisma.$transaction(async (tx) => {
    const person = await tx.user.findUnique({ where: { authSubject: sub }, select: { id: true } });
    if (!person) return { sitzungen: 0, vorgemerkt: false };

    const vorgemerkt = await tx.user.updateMany({
      where: { id: person.id, kontoEntferntAm: null },
      data: {
        name: PLATZHALTER_NAME,
        email: platzhalterAdresse(person.id),
        kontoEntferntAm: jetzt,
      },
    });
    const sitzungen = await tx.authSession.deleteMany({ where: { userId: person.id } });
    return { sitzungen: sitzungen.count, vorgemerkt: vorgemerkt.count === 1 };
  });
}

/**
 * Wen der Abgleich beim Konto nachschlägt: alle mit dem gemeinsamen Konto
 * verbundenen Personen, die noch nicht vorgemerkt sind.
 */
export async function verbundeneKennungen(): Promise<string[]> {
  const personen = await prisma.user.findMany({
    where: { authSubject: { not: null }, kontoEntferntAm: null },
    select: { authSubject: true },
    orderBy: { authSubject: 'asc' },
  });
  return personen.flatMap((person) => person.authSubject ?? []);
}

/**
 * Täglicher Lauf, vorerst als Trockenlauf: zählt, wer vorgemerkt ist und bei
 * wem die Frist um ist, und löscht nichts. Meldet Fehler selbst und gibt dann
 * `false` zurück, damit der Aufrufer sie nicht als Erfolg ausgibt. Startet ihn
 * keine Anfrage, sondern ein Zeitplan, bekommt der Lauf eine eigene Kennung.
 */
export async function loeschlaufTrocken(
  requestId: string = neueAnfrageId(),
  jetzt: Date = new Date(),
): Promise<boolean> {
  const grenze = new Date(jetzt.getTime() - LOESCHFRIST_TAGE * 24 * 60 * 60 * 1000);
  try {
    const vorgemerkt = await prisma.user.count({ where: { kontoEntferntAm: { not: null } } });
    const faellig = await prisma.user.count({ where: { kontoEntferntAm: { lt: grenze } } });
    protokoll.info('Gelöschte Konten, Trockenlauf', {
      requestId,
      vorgemerkt,
      faellig,
      fristTage: LOESCHFRIST_TAGE,
    });
    return true;
  } catch (fehler) {
    protokoll.error('Gelöschte Konten nicht gezählt', {
      requestId,
      errorType: fehler instanceof Error ? fehler.name : 'unbekannt',
    });
    await sendeFehler({
      quelle: 'server',
      typ: 'KontoLoeschlauf',
      meldung: 'Gelöschte Konten nicht gezählt',
      route: 'konto-loeschlauf',
      art: 'zeitplan',
    });
    return false;
  }
}
