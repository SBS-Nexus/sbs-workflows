-- Frist für das Prüfprotokoll (src/server/organisation/protokollfrist.ts):
-- Der stündliche Lauf löscht nach Alter über alle Organisationen.
-- CreateIndex
CREATE INDEX "audit_entries_createdAt_idx" ON "audit_entries"("createdAt");
