-- Allow reusing role names once the previous record is soft-deleted.
DROP INDEX IF EXISTS "roles_name_key";

CREATE UNIQUE INDEX "roles_name_active_key" ON "roles"("name") WHERE "deleted_at" IS NULL;
