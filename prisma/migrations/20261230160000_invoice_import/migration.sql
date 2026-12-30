-- AlterTable (additive, safe: existing rows get '' / NULL)
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "importFile" JSONB;
