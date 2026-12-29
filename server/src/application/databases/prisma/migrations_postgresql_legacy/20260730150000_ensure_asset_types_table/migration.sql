
-- Ensure asset_types table exists (idempotent — safe on parent/server DB)
-- Use when migration history shows applied but the table is missing, or on DBs
-- that skipped 20260729075246_add_asset_type_table.

-- CreateEnum (idempotent)
DO $$
BEGIN
  CREATE TYPE "asset_type_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "asset_types" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "required_info" JSONB,
    "status" "asset_type_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "asset_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "asset_types_status_idx" ON "asset_types"("status");
CREATE INDEX IF NOT EXISTS "asset_types_deleted_at_idx" ON "asset_types"("deleted_at");
CREATE INDEX IF NOT EXISTS "asset_types_record_approval_status_idx" ON "asset_types"("record_approval_status");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'asset_types_created_by_fkey') THEN
    ALTER TABLE "asset_types" ADD CONSTRAINT "asset_types_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'asset_types_updated_by_fkey') THEN
    ALTER TABLE "asset_types" ADD CONSTRAINT "asset_types_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Align timestamp columns when table existed with legacy TIMESTAMP types
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'asset_types'
      AND column_name = 'deleted_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "asset_types"
      ALTER COLUMN "deleted_at" TYPE INTEGER USING (
        CASE WHEN "deleted_at" IS NULL THEN NULL
        ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
      );
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'asset_types'
      AND column_name = 'created_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "asset_types"
      ALTER COLUMN "created_at" DROP DEFAULT,
      ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
      ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
      ALTER COLUMN "created_at" SET DEFAULT 0,
      ALTER COLUMN "updated_at" SET DEFAULT 0;
  END IF;
END $$;
