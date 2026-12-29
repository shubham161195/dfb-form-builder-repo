-- CreateEnum
CREATE TYPE "login_status_enum" AS ENUM ('success', 'failed');

-- DropForeignKey
ALTER TABLE "branch_masters" DROP CONSTRAINT "branch_masters_city_id_fkey";

-- DropForeignKey
ALTER TABLE "branch_masters" DROP CONSTRAINT "branch_masters_district_id_fkey";

-- DropForeignKey
ALTER TABLE "branch_masters" DROP CONSTRAINT "branch_masters_state_id_fkey";

-- DropForeignKey
ALTER TABLE "city_masters" DROP CONSTRAINT "city_masters_created_by_fkey";

-- DropForeignKey
ALTER TABLE "city_masters" DROP CONSTRAINT "city_masters_district_id_fkey";

-- DropForeignKey
ALTER TABLE "city_masters" DROP CONSTRAINT "city_masters_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "district_masters" DROP CONSTRAINT "district_masters_created_by_fkey";

-- DropForeignKey
ALTER TABLE "district_masters" DROP CONSTRAINT "district_masters_state_id_fkey";

-- DropForeignKey
ALTER TABLE "district_masters" DROP CONSTRAINT "district_masters_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "user_master" DROP CONSTRAINT "user_master_photo_id_fkey";

-- DropIndex
DROP INDEX "branch_masters_city_id_idx";

-- DropIndex
DROP INDEX "branch_masters_district_id_idx";

-- DropIndex
DROP INDEX "branch_masters_state_id_idx";

-- DropIndex
DROP INDEX "user_master_photo_id_idx";

-- AlterTable
ALTER TABLE "branch_masters" DROP COLUMN "city_id",
DROP COLUMN "contact_no",
DROP COLUMN "district_id",
DROP COLUMN "state_id";

-- AlterTable
ALTER TABLE "role_menu_permissions" DROP COLUMN "can_import";

-- AlterTable
ALTER TABLE "user_master" DROP COLUMN "mobile_no2",
DROP COLUMN "photo_id",
DROP COLUMN "remarks";

-- DropTable
DROP TABLE "city_masters";

-- DropTable
DROP TABLE "district_masters";

-- DropEnum
DROP TYPE "city_status_enum";

-- DropEnum
DROP TYPE "district_status_enum";

-- CreateTable
CREATE TABLE "login_history" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "login_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "login_status_enum" NOT NULL,
    "login_device" VARCHAR(255),

    CONSTRAINT "login_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "login_history_user_id_idx" ON "login_history"("user_id");

-- CreateIndex
CREATE INDEX "login_history_login_time_idx" ON "login_history"("login_time");

-- CreateIndex
CREATE INDEX "login_history_status_idx" ON "login_history"("status");

-- AddForeignKey
ALTER TABLE "login_history" ADD CONSTRAINT "login_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
