-- Duplicate of 20260730124753_add_inventory_table (hygen). Idempotent for safe re-runs after partial apply.

-- CreateEnum (idempotent)
DO $$
BEGIN
  CREATE TYPE "inventory_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "inventory_masters" (
    "id" SERIAL NOT NULL,
    "vendor_id" INTEGER,
    "sku_id" INTEGER,
    "quantity" INTEGER NOT NULL,
    "expiry_date" INTEGER NOT NULL,
    "branch_id" INTEGER,
    "status" "inventory_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "inventory_masters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "inventory_masters_status_idx" ON "inventory_masters"("status");
CREATE INDEX IF NOT EXISTS "inventory_masters_deleted_at_idx" ON "inventory_masters"("deleted_at");
CREATE INDEX IF NOT EXISTS "inventory_masters_record_approval_status_idx" ON "inventory_masters"("record_approval_status");
CREATE INDEX IF NOT EXISTS "inventory_masters_vendor_id_idx" ON "inventory_masters"("vendor_id");
CREATE INDEX IF NOT EXISTS "inventory_masters_sku_id_idx" ON "inventory_masters"("sku_id");
CREATE INDEX IF NOT EXISTS "inventory_masters_branch_id_idx" ON "inventory_masters"("branch_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_masters_vendor_id_fkey') THEN
    ALTER TABLE "inventory_masters" ADD CONSTRAINT "inventory_masters_vendor_id_fkey"
      FOREIGN KEY ("vendor_id") REFERENCES "vendor_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_masters_sku_id_fkey') THEN
    ALTER TABLE "inventory_masters" ADD CONSTRAINT "inventory_masters_sku_id_fkey"
      FOREIGN KEY ("sku_id") REFERENCES "sku_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_masters_branch_id_fkey') THEN
    ALTER TABLE "inventory_masters" ADD CONSTRAINT "inventory_masters_branch_id_fkey"
      FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_masters_created_by_fkey') THEN
    ALTER TABLE "inventory_masters" ADD CONSTRAINT "inventory_masters_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_masters_updated_by_fkey') THEN
    ALTER TABLE "inventory_masters" ADD CONSTRAINT "inventory_masters_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
