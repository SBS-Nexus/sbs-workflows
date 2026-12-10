-- E5.7: Modulziel im Lernplan (docs/E5-PLAN.md, Abschnitt 12).
-- Ein Eintrag gibt optional ein Modul des Pfads vor; das Ziel ist dann „alle
-- Lektionen des Moduls“, eine Lektionszahl entfällt. Der Titel wird beim
-- Anlegen festgehalten, damit Plan und Prüfprotokoll lesbar bleiben, auch
-- wenn die App gerade nicht erreichbar ist. `IS NOT NULL` ausdrücklich: Ein
-- CHECK mit NULL-Ergebnis gilt in Postgres als erfüllt.

ALTER TABLE "learning_plan_items" ADD COLUMN "moduleSlug" TEXT;
ALTER TABLE "learning_plan_items" ADD COLUMN "moduleTitle" TEXT;

ALTER TABLE "learning_plan_items" ADD CONSTRAINT "learning_plan_items_module_check" CHECK (
  ("moduleSlug" IS NULL AND "moduleTitle" IS NULL)
  OR (
    "moduleSlug" ~ '^[a-z0-9][a-z0-9-]{0,63}$'
    AND "moduleTitle" IS NOT NULL
    AND char_length("moduleTitle") BETWEEN 1 AND 200
    AND "targetLessons" IS NULL
  )
);
