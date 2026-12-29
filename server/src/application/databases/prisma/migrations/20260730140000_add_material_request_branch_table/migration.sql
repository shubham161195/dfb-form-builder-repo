
-- Add material_request_branches table (idempotent — safe on parent/server DB)

-- CreateEnum (idempotent)
DO $$
BEGIN
  CREATE TYPE "material_request_branch_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "material_request_branches" (
    "id" SERIAL NOT NULL,
    "material_id" INTEGER NOT NULL,
    "sku_id" INTEGER,
    "quantity" INTEGER NOT NULL,
    "price_paid" DECIMAL(12,2),
    "preparation_date" INTEGER,
    "expiration_date" INTEGER,
    "central_supplier_acceptance" BOOLEAN NOT NULL DEFAULT false,
    "local_supplier_assigned" BOOLEAN NOT NULL DEFAULT false,
    "branch_id" INTEGER NOT NULL,
    "requested_date" INTEGER NOT NULL,
    "status" "material_request_branch_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "material_request_branches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "material_request_branches_status_idx" ON "material_request_branches"("status");
CREATE INDEX IF NOT EXISTS "material_request_branches_deleted_at_idx" ON "material_request_branches"("deleted_at");
CREATE INDEX IF NOT EXISTS "material_request_branches_record_approval_status_idx" ON "material_request_branches"("record_approval_status");
CREATE INDEX IF NOT EXISTS "material_request_branches_material_id_idx" ON "material_request_branches"("material_id");
CREATE INDEX IF NOT EXISTS "material_request_branches_sku_id_idx" ON "material_request_branches"("sku_id");
CREATE INDEX IF NOT EXISTS "material_request_branches_branch_id_idx" ON "material_request_branches"("branch_id");
CREATE INDEX IF NOT EXISTS "material_request_branches_requested_date_idx" ON "material_request_branches"("requested_date");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'material_request_branches_material_id_fkey') THEN
    ALTER TABLE "material_request_branches" ADD CONSTRAINT "material_request_branches_material_id_fkey"
      FOREIGN KEY ("material_id") REFERENCES "materials"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'material_request_branches_sku_id_fkey') THEN
    ALTER TABLE "material_request_branches" ADD CONSTRAINT "material_request_branches_sku_id_fkey"
      FOREIGN KEY ("sku_id") REFERENCES "sku_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'material_request_branches_branch_id_fkey') THEN
    ALTER TABLE "material_request_branches" ADD CONSTRAINT "material_request_branches_branch_id_fkey"
      FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'material_request_branches_created_by_fkey') THEN
    ALTER TABLE "material_request_branches" ADD CONSTRAINT "material_request_branches_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'material_request_branches_updated_by_fkey') THEN
    ALTER TABLE "material_request_branches" ADD CONSTRAINT "material_request_branches_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
