-- Fix status column enum mismatch:
-- table used default_recipe_status_enum, Prisma expects default_recipe_master_status_enum

DO $$
BEGIN
  CREATE TYPE "default_recipe_master_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "default_recipe_masters"
  ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "default_recipe_masters"
  ALTER COLUMN "status" TYPE "default_recipe_master_status_enum"
  USING ("status"::text::"default_recipe_master_status_enum");

ALTER TABLE "default_recipe_masters"
  ALTER COLUMN "status" SET DEFAULT 'active'::"default_recipe_master_status_enum";

DROP TYPE IF EXISTS "default_recipe_status_enum";
