-- AlterTable
ALTER TABLE "billing_subscriptions" ADD COLUMN "collectionMethod" TEXT NOT NULL DEFAULT 'charge_automatically';

-- CreateTable
CREATE TABLE "offer_requests" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "seats" INTEGER NOT NULL,
    "poNumber" TEXT,
    "message" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "requestedBySub" TEXT NOT NULL,
    "requestedByName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "offer_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "offer_requests_organizationId_createdAt_idx" ON "offer_requests"("organizationId", "createdAt");

-- AddForeignKey
ALTER TABLE "offer_requests" ADD CONSTRAINT "offer_requests_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- E7.5a: nur die vorgesehenen Werte, höchstens eine offene Anfrage je Organisation.
ALTER TABLE "billing_subscriptions" ADD CONSTRAINT "billing_subscriptions_collectionMethod_check" CHECK ("collectionMethod" IN ('charge_automatically', 'send_invoice'));
ALTER TABLE "offer_requests" ADD CONSTRAINT "offer_requests_status_check" CHECK ("status" IN ('open', 'accepted', 'withdrawn'));
ALTER TABLE "offer_requests" ADD CONSTRAINT "offer_requests_seats_check" CHECK ("seats" BETWEEN 50 AND 10000);
CREATE UNIQUE INDEX "offer_requests_eine_offene" ON "offer_requests"("organizationId") WHERE "status" = 'open';
