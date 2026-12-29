-- Allow reusing branch codes once the previous record is soft-deleted.
DROP INDEX IF EXISTS "branch_masters_branch_code_key";

CREATE UNIQUE INDEX "branch_masters_branch_code_active_key" ON "branch_masters"("branch_code") WHERE "deleted_at" IS NULL;
