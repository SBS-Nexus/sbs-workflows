-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "trialEndsAt" TIMESTAMP(3);

-- E7.3: Laufende Testphasen enden 30 Tage nach Anlage, wie auf /preise beschrieben.
UPDATE "organizations"
SET "trialEndsAt" = "createdAt" + INTERVAL '30 days'
WHERE "status" = 'TRIAL';
