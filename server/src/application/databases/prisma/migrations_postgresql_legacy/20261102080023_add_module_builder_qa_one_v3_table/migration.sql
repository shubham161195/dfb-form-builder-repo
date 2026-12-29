-- ***** Start Form Builder Testing *****
-- CreateEnum
CREATE TYPE "module_builder_qa_one_v3_status_enum" AS ENUM ('active', 'inactive');

-- CreateTable
CREATE TABLE "module_builder_qa_one_v3s" (
    "id" SERIAL NOT NULL,
    "test_name" VARCHAR(255) NOT NULL,
    "contact_preference" VARCHAR(255) NOT NULL,
    "attachment" VARCHAR(255) NOT NULL,
    "category" VARCHAR(255) NOT NULL,
    "channels" JSONB,
    "favorite_color" VARCHAR(255) NOT NULL,
    "start_date" VARCHAR(255) NOT NULL,
    "start_datetime" VARCHAR(255) NOT NULL,
    "contact_email" VARCHAR(255) NOT NULL,
    "internal_code" VARCHAR(50) NOT NULL,
    "report_month" VARCHAR(255) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "access_password" VARCHAR(255) NOT NULL,
    "priority_score" INTEGER NOT NULL,
    "record_search" VARCHAR(255) NOT NULL,
    "contact_phone" VARCHAR(20) NOT NULL,
    "preferred_time" VARCHAR(255) NOT NULL,
    "reference_url" VARCHAR(255) NOT NULL,
    "week_start" VARCHAR(255) NOT NULL,
    "state_id" INTEGER,
    "district_id" INTEGER,
    "city_id" INTEGER,
    "status" "module_builder_qa_one_v3_status_enum" NOT NULL DEFAULT 'active',
    "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "module_builder_qa_one_v3s_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "module_builder_qa_one_v3s_status_idx" ON "module_builder_qa_one_v3s"("status");
CREATE INDEX "module_builder_qa_one_v3s_deleted_at_idx" ON "module_builder_qa_one_v3s"("deleted_at");
CREATE INDEX "module_builder_qa_one_v3s_record_approval_status_idx" ON "module_builder_qa_one_v3s"("record_approval_status");
CREATE INDEX "module_builder_qa_one_v3s_internal_code_idx" ON "module_builder_qa_one_v3s"("internal_code");
CREATE INDEX "module_builder_qa_one_v3s_state_id_idx" ON "module_builder_qa_one_v3s"("state_id");
CREATE INDEX "module_builder_qa_one_v3s_district_id_idx" ON "module_builder_qa_one_v3s"("district_id");
CREATE INDEX "module_builder_qa_one_v3s_city_id_idx" ON "module_builder_qa_one_v3s"("city_id");

-- AddForeignKey
ALTER TABLE "module_builder_qa_one_v3s" ADD CONSTRAINT "module_builder_qa_one_v3s_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "module_builder_qa_one_v3s" ADD CONSTRAINT "module_builder_qa_one_v3s_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "module_builder_qa_one_v3s" ADD CONSTRAINT "module_builder_qa_one_v3s_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "city_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "module_builder_qa_one_v3s" ADD CONSTRAINT "module_builder_qa_one_v3s_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "module_builder_qa_one_v3s" ADD CONSTRAINT "module_builder_qa_one_v3s_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- **** End Form Builder Testing ****
