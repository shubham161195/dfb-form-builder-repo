-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "qa_field_coverage_one_status_enum" AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "qa_field_coverage_ones" (
    "id" SERIAL NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "contact_email" VARCHAR(255) NOT NULL,
    "access_password" VARCHAR(255) NOT NULL,
    "contact_phone" VARCHAR(20) NOT NULL,
    "website" VARCHAR(255) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "record_search" VARCHAR(255) NOT NULL,
    "start_date" VARCHAR(255) NOT NULL,
    "start_time" VARCHAR(255) NOT NULL,
    "start_datetime" VARCHAR(255) NOT NULL,
    "report_month" VARCHAR(255) NOT NULL,
    "week_start" VARCHAR(255) NOT NULL,
    "favorite_color" VARCHAR(255) NOT NULL,
    "priority_score" INTEGER NOT NULL,
    "attachment" VARCHAR(255),
    "category" VARCHAR(255) NOT NULL,
    "channels" JSONB,
    "internal_note" VARCHAR(255),
    "state_id" INTEGER,
    "district_id" INTEGER,
    "city_id" INTEGER,
    "status" "qa_field_coverage_one_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "qa_field_coverage_ones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_status_idx" ON "qa_field_coverage_ones"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_deleted_at_idx" ON "qa_field_coverage_ones"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_record_approval_status_idx" ON "qa_field_coverage_ones"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_state_id_idx" ON "qa_field_coverage_ones"("state_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_district_id_idx" ON "qa_field_coverage_ones"("district_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_field_coverage_ones_city_id_idx" ON "qa_field_coverage_ones"("city_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "qa_field_coverage_ones" ADD CONSTRAINT "qa_field_coverage_ones_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "qa_field_coverage_ones" ADD CONSTRAINT "qa_field_coverage_ones_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "qa_field_coverage_ones" ADD CONSTRAINT "qa_field_coverage_ones_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "city_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "qa_field_coverage_ones" ADD CONSTRAINT "qa_field_coverage_ones_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "qa_field_coverage_ones" ADD CONSTRAINT "qa_field_coverage_ones_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

