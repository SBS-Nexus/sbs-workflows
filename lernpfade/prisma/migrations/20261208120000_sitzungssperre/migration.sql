-- E05B: Sperrvermerke des gemeinsamen Kontos (src/server/konto/sperrliste.ts).
-- CreateTable
CREATE TABLE "session_revocations" (
    "sub" TEXT NOT NULL,
    "notBefore" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_revocations_pkey" PRIMARY KEY ("sub")
);

-- CreateIndex
CREATE INDEX "session_revocations_notBefore_idx" ON "session_revocations"("notBefore");
