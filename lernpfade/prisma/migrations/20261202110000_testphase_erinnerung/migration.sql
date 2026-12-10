-- CreateTable
CREATE TABLE "trial_reminders" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trial_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trial_reminders_organizationId_kind_key" ON "trial_reminders"("organizationId", "kind");

-- AddForeignKey
ALTER TABLE "trial_reminders" ADD CONSTRAINT "trial_reminders_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- E7.3b: nur die beiden vorgesehenen Erinnerungen.
ALTER TABLE "trial_reminders" ADD CONSTRAINT "trial_reminders_kind_check" CHECK ("kind" IN ('7', '1'));
