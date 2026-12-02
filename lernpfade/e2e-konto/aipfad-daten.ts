import pg from 'pg';

/**
 * Testdaten direkt in der Datenbank von AIPfad, nur für die Strecke gegen
 * echten ZITADEL (konto-e2e.yml, `AIPFAD_DATABASE_URL`). Wie AIPfad eine
 * Lektion abschließt (jede Aufgabe einmal bestanden), prüft AIPfad selbst;
 * hier zählt, was der Hub aus Team- und Fortschritts-Quelle macht.
 */
function adresse(): string {
  const wert = process.env.AIPFAD_DATABASE_URL;
  if (!wert) throw new Error('AIPFAD_DATABASE_URL fehlt: Die Strecke braucht die Datenbank von AIPfad.');
  return wert;
}

async function mitAipfad<T>(arbeit: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: adresse() });
  await client.connect();
  try {
    return await arbeit(client);
  } finally {
    await client.end();
  }
}

/** Markiert alle Lektionen eines Moduls für die Person als abgeschlossen; gibt die Zahl zurück. */
export async function modulAbschliessen(email: string, modul: string): Promise<number> {
  return mitAipfad(async (client) => {
    const r = await client.query(
      `INSERT INTO lesson_progress (id, "userId", "lessonId", state, "completedAt", "updatedAt")
       SELECT 'e2e-' || md5(u.id || l.id), u.id, l.id, 'COMPLETED'::"LessonState", now(), now()
       FROM users u
       JOIN course_modules m ON m.slug = $2
       JOIN lessons l ON l."moduleId" = m.id
       WHERE u.email = $1
       ON CONFLICT ("userId", "lessonId") DO UPDATE
         SET state = 'COMPLETED'::"LessonState",
             "completedAt" = COALESCE(lesson_progress."completedAt", now()),
             "updatedAt" = now()`,
      [email, modul],
    );
    return r.rowCount ?? 0;
  });
}

/** Nimmt den Fortschritt der Person im Modul wieder heraus, damit nachfolgende Strecken nichts davon sehen. */
export async function modulZuruecksetzen(email: string, modul: string): Promise<void> {
  await mitAipfad((client) =>
    client.query(
      `DELETE FROM lesson_progress lp
       USING users u, lessons l, course_modules m
       WHERE lp."userId" = u.id AND lp."lessonId" = l.id AND l."moduleId" = m.id
         AND u.email = $1 AND m.slug = $2`,
      [email, modul],
    ),
  );
}
