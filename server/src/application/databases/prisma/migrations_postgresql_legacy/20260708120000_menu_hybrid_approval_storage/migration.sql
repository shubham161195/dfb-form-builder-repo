-- Route uniqueness for pending creates (enum/columns applied in 20260708095144_migration).
CREATE UNIQUE INDEX IF NOT EXISTS "menus_route_active_key" ON "menus"("route") WHERE "deleted_at" IS NULL;
