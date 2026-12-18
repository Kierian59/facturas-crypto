-- CreateTable
CREATE TABLE "CryptoOperation" (
    "userId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'compra',
    "token" TEXT NOT NULL DEFAULT '',
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "eurValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "feesEur" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "platform" TEXT NOT NULL DEFAULT '',
    "txHash" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TEXT NOT NULL DEFAULT '',
    "updatedAt" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "CryptoOperation_pkey" PRIMARY KEY ("userId","id")
);

-- CreateIndex
CREATE INDEX "CryptoOperation_userId_idx" ON "CryptoOperation"("userId");
