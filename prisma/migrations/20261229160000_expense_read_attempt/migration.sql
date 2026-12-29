-- AlterTable (additive, safe: existing rows get '')
ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "readAttempt" TEXT NOT NULL DEFAULT '';
