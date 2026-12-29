-- AlterTable
ALTER TABLE "roles" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "roles_deleted_at_idx" ON "roles"("deleted_at");
