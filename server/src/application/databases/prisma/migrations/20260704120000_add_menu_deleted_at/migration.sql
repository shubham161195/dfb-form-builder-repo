-- AlterTable
ALTER TABLE "menus" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "menus_deleted_at_idx" ON "menus"("deleted_at");
