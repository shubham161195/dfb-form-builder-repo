-- Repair migration: restore columns/tables dropped by 20260722090304_migration
-- so the DB matches the current Prisma models.

-- Recreate enums
DO $$
BEGIN
  CREATE TYPE "district_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "city_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Recreate district_masters
CREATE TABLE IF NOT EXISTS "district_masters" (
    "id" SERIAL NOT NULL,
    "district_name" VARCHAR(255) NOT NULL,
    "state_id" INTEGER,
    "status" "district_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" TIMESTAMP(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "district_masters_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "district_masters_status_idx" ON "district_masters"("status");
CREATE INDEX IF NOT EXISTS "district_masters_deleted_at_idx" ON "district_masters"("deleted_at");
CREATE INDEX IF NOT EXISTS "district_masters_record_approval_status_idx" ON "district_masters"("record_approval_status");
CREATE INDEX IF NOT EXISTS "district_masters_state_id_idx" ON "district_masters"("state_id");

-- Recreate city_masters
CREATE TABLE IF NOT EXISTS "city_masters" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "district_id" INTEGER,
    "status" "city_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" TIMESTAMP(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "city_masters_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "city_masters_status_idx" ON "city_masters"("status");
CREATE INDEX IF NOT EXISTS "city_masters_deleted_at_idx" ON "city_masters"("deleted_at");
CREATE INDEX IF NOT EXISTS "city_masters_record_approval_status_idx" ON "city_masters"("record_approval_status");
CREATE INDEX IF NOT EXISTS "city_masters_district_id_idx" ON "city_masters"("district_id");

-- Restore branch location fields
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "contact_no" VARCHAR(20);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "state_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "district_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "city_id" INTEGER;

CREATE INDEX IF NOT EXISTS "branch_masters_state_id_idx" ON "branch_masters"("state_id");
CREATE INDEX IF NOT EXISTS "branch_masters_district_id_idx" ON "branch_masters"("district_id");
CREATE INDEX IF NOT EXISTS "branch_masters_city_id_idx" ON "branch_masters"("city_id");

-- Restore user fields
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "mobile_no2" VARCHAR(20);
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "remarks" TEXT;
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "photo_id" INTEGER;

CREATE INDEX IF NOT EXISTS "user_master_photo_id_idx" ON "user_master"("photo_id");

-- Restore can_import
ALTER TABLE "role_menu_permissions" ADD COLUMN IF NOT EXISTS "can_import" BOOLEAN NOT NULL DEFAULT false;

-- Foreign keys
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'district_masters_created_by_fkey') THEN
    ALTER TABLE "district_masters"
      ADD CONSTRAINT "district_masters_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'district_masters_updated_by_fkey') THEN
    ALTER TABLE "district_masters"
      ADD CONSTRAINT "district_masters_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'district_masters_state_id_fkey') THEN
    ALTER TABLE "district_masters"
      ADD CONSTRAINT "district_masters_state_id_fkey"
      FOREIGN KEY ("state_id") REFERENCES "state_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'city_masters_created_by_fkey') THEN
    ALTER TABLE "city_masters"
      ADD CONSTRAINT "city_masters_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'city_masters_updated_by_fkey') THEN
    ALTER TABLE "city_masters"
      ADD CONSTRAINT "city_masters_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "user_master"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'city_masters_district_id_fkey') THEN
    ALTER TABLE "city_masters"
      ADD CONSTRAINT "city_masters_district_id_fkey"
      FOREIGN KEY ("district_id") REFERENCES "district_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_state_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_state_id_fkey"
      FOREIGN KEY ("state_id") REFERENCES "state_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_district_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_district_id_fkey"
      FOREIGN KEY ("district_id") REFERENCES "district_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_city_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_city_id_fkey"
      FOREIGN KEY ("city_id") REFERENCES "city_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_master_photo_id_fkey') THEN
    ALTER TABLE "user_master"
      ADD CONSTRAINT "user_master_photo_id_fkey"
      FOREIGN KEY ("photo_id") REFERENCES "file_metadata"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
