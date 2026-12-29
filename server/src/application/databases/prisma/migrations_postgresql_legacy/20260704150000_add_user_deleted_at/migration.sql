-- AlterTable
ALTER TABLE "user_master" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "user_master_deleted_at_idx" ON "user_master"("deleted_at");
