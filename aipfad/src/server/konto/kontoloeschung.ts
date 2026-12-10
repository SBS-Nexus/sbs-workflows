import 'server-only';
import { appendAuditEventInTransaction } from '@/server/audit/service';
import { prisma } from '@/server/db/prisma';

/**
 * Löscht ein Konto mit allen nutzereigenen Daten (E04C/ENT-B05).
 *
 * Die abhängigen Zeilen entfernen die Löschregeln im Datenmodell. Bestehen
 * bleiben die Auditzeilen der Person, darunter `ACCOUNT_DELETED`: Sie tragen
 * nur die Kennung des Kontos und verfallen nach `AUDIT_RETENTION_DAYS`.
 *
 * Ob gelöscht werden darf, prüft der Aufrufer (`konto-actions.ts`).
 */
export async function loescheKonto(userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await appendAuditEventInTransaction(tx, {
      action: 'ACCOUNT_DELETED',
      actorUserId: userId,
      targetType: 'User',
      targetId: userId,
    });
    await tx.user.delete({ where: { id: userId } });
  });
}
