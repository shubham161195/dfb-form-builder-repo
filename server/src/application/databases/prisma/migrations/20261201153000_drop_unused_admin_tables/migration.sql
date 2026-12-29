-- Remove admin modules that retained screens no longer use.
-- sku_masters still references recipe_masters and default_recipe_masters, so those tables stay.
-- user_master.shift_id and branch_masters lookup columns stay.

DELETE FROM "role_menu_permissions"
WHERE "menu_id" IN (
  SELECT "id"
  FROM "menus"
  WHERE "route" IN (
    '/admin/staff-managements',
    '/admin/inventories',
    '/admin/material-request-branches',
    '/admin/assets',
    '/admin/asset-types',
    '/admin/waste-masters',
    '/admin/materials',
    '/admin/shift-masters',
    '/admin/menu-cards',
    '/admin/skus',
    '/admin/vendor-masters',
    '/admin/approval-requests',
    '/admin/activity-logs',
    '/admin/test-dynamic-products',
    '/admin/test-dynamic-forms',
    '/admin/form-builder/submissions',
    '/admin/form-builder/audit-logs',
    '/admin/default-recipe-masters',
    '/admin/customers',
    '/admin/recipes',
    '/admin/user-managements',
    '/admin/qa-input-test-ones',
    '/admin/library-managements',
    '/admin/family-informations'
  )
  OR "parent_id" IN (
    SELECT "id"
    FROM "menus"
    WHERE "route" IN (
      '/admin/staff-managements',
      '/admin/inventories',
      '/admin/material-request-branches',
      '/admin/assets',
      '/admin/asset-types',
      '/admin/waste-masters',
      '/admin/materials',
      '/admin/shift-masters',
      '/admin/menu-cards',
      '/admin/skus',
      '/admin/vendor-masters',
      '/admin/approval-requests',
      '/admin/activity-logs',
      '/admin/test-dynamic-products',
      '/admin/test-dynamic-forms',
      '/admin/form-builder/submissions',
      '/admin/form-builder/audit-logs',
      '/admin/default-recipe-masters',
      '/admin/customers',
      '/admin/recipes',
      '/admin/user-managements',
      '/admin/qa-input-test-ones',
      '/admin/library-managements',
      '/admin/family-informations'
    )
  )
);

DELETE FROM "menus"
WHERE "parent_id" IN (
  SELECT "id"
  FROM "menus"
  WHERE "route" IN (
    '/admin/staff-managements',
    '/admin/inventories',
    '/admin/material-request-branches',
    '/admin/assets',
    '/admin/asset-types',
    '/admin/waste-masters',
    '/admin/materials',
    '/admin/shift-masters',
    '/admin/menu-cards',
    '/admin/skus',
    '/admin/vendor-masters',
    '/admin/approval-requests',
    '/admin/activity-logs',
    '/admin/test-dynamic-products',
    '/admin/test-dynamic-forms',
    '/admin/form-builder/submissions',
    '/admin/form-builder/audit-logs',
    '/admin/default-recipe-masters',
    '/admin/customers',
    '/admin/recipes',
    '/admin/user-managements',
    '/admin/qa-input-test-ones',
    '/admin/library-managements',
    '/admin/family-informations'
  )
);

DELETE FROM "menus"
WHERE "route" IN (
  '/admin/staff-managements',
  '/admin/inventories',
  '/admin/material-request-branches',
  '/admin/assets',
  '/admin/asset-types',
  '/admin/waste-masters',
  '/admin/materials',
  '/admin/shift-masters',
  '/admin/menu-cards',
  '/admin/skus',
  '/admin/vendor-masters',
  '/admin/approval-requests',
  '/admin/activity-logs',
  '/admin/test-dynamic-products',
  '/admin/test-dynamic-forms',
  '/admin/form-builder/submissions',
  '/admin/form-builder/audit-logs',
  '/admin/default-recipe-masters',
  '/admin/customers',
  '/admin/recipes',
  '/admin/user-managements',
  '/admin/qa-input-test-ones',
  '/admin/library-managements',
  '/admin/family-informations'
);

DROP TABLE IF EXISTS "material_request_branches" CASCADE;
DROP TABLE IF EXISTS "inventory_masters" CASCADE;
DROP TABLE IF EXISTS "waste_masters" CASCADE;
DROP TABLE IF EXISTS "assets" CASCADE;
DROP TABLE IF EXISTS "asset_types" CASCADE;
DROP TABLE IF EXISTS "customers" CASCADE;
DROP TABLE IF EXISTS "staff_managements" CASCADE;
DROP TABLE IF EXISTS "notification_logs" CASCADE;
DROP TABLE IF EXISTS "test_checks" CASCADE;
DROP TABLE IF EXISTS "module_builder_qa_one_v3s" CASCADE;
DROP TABLE IF EXISTS "qa_field_coverage_ones" CASCADE;

DROP TYPE IF EXISTS "staff_management_status_enum" CASCADE;
DROP TYPE IF EXISTS "inventory_status_enum" CASCADE;
DROP TYPE IF EXISTS "assets_status_enum" CASCADE;
DROP TYPE IF EXISTS "asset_type_status_enum" CASCADE;
DROP TYPE IF EXISTS "waste_master_status_enum" CASCADE;
DROP TYPE IF EXISTS "material_request_branch_status_enum" CASCADE;
DROP TYPE IF EXISTS "customer_status_enum" CASCADE;
DROP TYPE IF EXISTS "notification_status_enum" CASCADE;
DROP TYPE IF EXISTS "notification_channel_enum" CASCADE;
