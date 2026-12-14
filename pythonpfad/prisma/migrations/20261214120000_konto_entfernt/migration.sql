-- E05B: Vormerkung zum Löschen, sobald das gemeinsame Konto gelöscht ist.
-- Leer heißt: Das Konto besteht. Gefüllt wird die Spalte nur vom
-- Konto-Ereignis `user.removed` (docs/learning-auth/zentral-loeschung.ts).
ALTER TABLE "users" ADD COLUMN "kontoEntferntAm" TIMESTAMP(3);
