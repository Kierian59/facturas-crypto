-- AlterTable (additive, safe: existing rows get NULL)
ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "docCheck" JSONB;
