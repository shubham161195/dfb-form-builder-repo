-- Align the menus route uniqueness with the application-level `routeExists` check.
-- A rejected CREATE leaves its staged row in place (deleted_at IS NULL, status = 'rejected')
-- for auditability, so the previous index kept the route reserved forever and blocked
-- re-creation with a misleading "A record with the same route already exists" (P2002).
-- Excluding rejected rows lets a route freed by a rejection be reused, matching routeExists().
DROP INDEX IF EXISTS "menus_route_active_key";
CREATE UNIQUE INDEX IF NOT EXISTS "menus_route_active_key"
  ON "menus"("route")
  WHERE "deleted_at" IS NULL AND "record_approval_status" <> 'rejected';
