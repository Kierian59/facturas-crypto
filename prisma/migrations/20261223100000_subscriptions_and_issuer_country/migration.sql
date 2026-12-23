-- AlterTable : pays de l'émetteur (les comptes existants restent en Espagne)
ALTER TABLE "Settings" ADD COLUMN "countryCode" TEXT NOT NULL DEFAULT 'ES';

-- AlterTable : taux de TVA choisi (émetteurs hors Espagne uniquement)
ALTER TABLE "Invoice" ADD COLUMN "vatRate" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "UserSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "trialStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trialEndsAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'trialing',
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "currentPeriodEnd" TIMESTAMP(3),
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserSubscription_userId_key" ON "UserSubscription"("userId");

-- CreateIndex
CREATE INDEX "UserSubscription_stripeCustomerId_idx" ON "UserSubscription"("stripeCustomerId");

-- CreateIndex
CREATE INDEX "UserSubscription_stripeSubscriptionId_idx" ON "UserSubscription"("stripeSubscriptionId");

-- Utilisateurs existants avant cette migration : nouvel essai gratuit de 7 jours à partir du déploiement.
INSERT INTO "UserSubscription" ("id", "userId", "trialStartedAt", "trialEndsAt", "status", "cancelAtPeriodEnd", "createdAt", "updatedAt")
SELECT 'sub_' || md5(u."userId"), u."userId", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '7 days', 'trialing', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (
    SELECT "userId" FROM "Settings"
    UNION SELECT "userId" FROM "Client"
    UNION SELECT "userId" FROM "Invoice"
    UNION SELECT "userId" FROM "Expense"
    UNION SELECT "userId" FROM "CryptoOperation"
) AS u
ON CONFLICT ("userId") DO NOTHING;
