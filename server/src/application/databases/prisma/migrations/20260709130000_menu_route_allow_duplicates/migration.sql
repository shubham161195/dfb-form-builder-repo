-- Allow duplicate menu routes: drop the partial unique index on route.
-- Route lookups remain served by the plain non-unique index "menus_route_idx".
-- Note: with duplicates allowed, findByRoute()/menuByRoute cache now resolve to an
-- arbitrary matching menu when more than one shares a route.
DROP INDEX IF EXISTS "menus_route_active_key";
