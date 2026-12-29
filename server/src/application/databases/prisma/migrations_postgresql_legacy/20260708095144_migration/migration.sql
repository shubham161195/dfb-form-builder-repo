-- CreateEnum
CREATE TYPE "record_approval_status_enum" AS ENUM ('pending', 'approved', 'rejected');

-- AlterTable
ALTER TABLE "branch_masters" ADD COLUMN     "pending_previous_data" JSONB,
ADD COLUMN     "pending_proposed_data" JSONB,
ADD COLUMN     "pending_request_id" INTEGER,
ADD COLUMN     "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved';

-- AlterTable
ALTER TABLE "menus" ADD COLUMN     "pending_previous_data" JSONB,
ADD COLUMN     "pending_proposed_data" JSONB,
ADD COLUMN     "pending_request_id" INTEGER,
ADD COLUMN     "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved';

-- AlterTable
ALTER TABLE "roles" ADD COLUMN     "pending_previous_data" JSONB,
ADD COLUMN     "pending_proposed_data" JSONB,
ADD COLUMN     "pending_request_id" INTEGER,
ADD COLUMN     "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved';

-- AlterTable
ALTER TABLE "user_master" ADD COLUMN     "pending_previous_data" JSONB,
ADD COLUMN     "pending_proposed_data" JSONB,
ADD COLUMN     "pending_request_id" INTEGER,
ADD COLUMN     "record_approval_status" "record_approval_status_enum" NOT NULL DEFAULT 'approved';

-- DropEnum
DROP TYPE "approval_action_enum";

-- DropEnum
DROP TYPE "approval_mode_enum";

-- DropEnum
DROP TYPE "approval_request_status_enum";

-- DropEnum
DROP TYPE "approval_step_status_enum";

-- DropEnum
DROP TYPE "approver_type_enum";

-- CreateIndex
CREATE INDEX "branch_masters_record_approval_status_idx" ON "branch_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX "menus_record_approval_status_idx" ON "menus"("record_approval_status");

-- CreateIndex
CREATE INDEX "roles_record_approval_status_idx" ON "roles"("record_approval_status");

-- CreateIndex
CREATE INDEX "user_master_record_approval_status_idx" ON "user_master"("record_approval_status");
