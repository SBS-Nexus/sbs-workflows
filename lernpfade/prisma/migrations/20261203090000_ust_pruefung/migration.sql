-- CreateTable
CREATE TABLE "vat_checks" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "vatId" TEXT NOT NULL,
    "valid" BOOLEAN NOT NULL,
    "requestIdentifier" TEXT,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vat_checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vat_checks_organizationId_checkedAt_idx" ON "vat_checks"("organizationId", "checkedAt");

-- AddForeignKey
ALTER TABLE "vat_checks" ADD CONSTRAINT "vat_checks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- E7.4a: nur USt-IdNr. mit Ländervorsatz, groß geschrieben, ohne Leerzeichen.
ALTER TABLE "vat_checks" ADD CONSTRAINT "vat_checks_vatId_check" CHECK ("vatId" ~ '^[A-Z]{2}[0-9A-Z+*]{2,13}$');
