-- AlterTable
ALTER TABLE "branch_masters" ADD COLUMN     "parent_id" INTEGER;

-- CreateIndex
CREATE INDEX "branch_masters_parent_id_idx" ON "branch_masters"("parent_id");

-- AddForeignKey
ALTER TABLE "branch_masters" ADD CONSTRAINT "branch_masters_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "branch_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
