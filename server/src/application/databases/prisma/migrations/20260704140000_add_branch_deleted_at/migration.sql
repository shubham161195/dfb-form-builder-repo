-- AlterTable
ALTER TABLE "branch_masters" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "branch_masters_deleted_at_idx" ON "branch_masters"("deleted_at");
