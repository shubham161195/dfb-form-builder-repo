/**
 * RBAC Constants
 * Defines permission actions and the menu identifiers used by the
 * database-driven authorization middleware (`requirePermission`).
 */

/**
 * Permission Action Enum
 * Maps 1:1 to the boolean flag columns on `role_menu_permissions`
 * (view -> can_view, add -> can_add, approval -> can_approval, etc.).
 */
export enum PermissionAction {
  VIEW = 'view',
  ADD = 'add',
  EDIT = 'edit',
  DELETE = 'delete',
  EXPORT = 'export',
  IMPORT = 'import',
  STATUS = 'status',
  APPROVAL = 'approval',
}

/**
 * Menu Routes
 * The `menus.route` value that identifies each admin resource. Endpoints
 * declare which menu they belong to so the middleware can resolve the
 * matching `role_menu_permissions` row for the caller's role.
 *
 * NOTE: A menu row with this exact `route` must exist for permissions to be
 * configurable. Checks use the stored role-menu flags for every role.
 * `super_admin` always retains access to RBAC Permission so access can be restored.
 */
export const MenuRoute = {
  USERS: '/admin/users',
  ROLES: '/admin/roles',
  PERMISSIONS: '/admin/rbac-permissions',
  FORM_BUILDER: '/admin/form-builder/dashboard',
  FORM_BUILDER_INPUT_TYPES: '/admin/form-builder/input-types',
  FORM_BUILDER_VALIDATIONS: '/admin/form-builder/validations',
  FORM_BUILDER_FORMS: '/admin/form-builder/forms',
  BRANCHES: '/admin/branches',
  MENUS: '/admin/menus',
  LOGIN_HISTORY: '/admin/login-history',
  // HYGEN_API_ROUTES

  OPS_REPORTS: '/admin/reporting',


  SHIFT_ROSTERS: '/admin/staff-shift',


  LOCAL_CAMPAIGNS: '/admin/local-loyalty',


  STORE_STAFF_ACCOUNTS: '/admin/store-user-management',


  STOCK_ORDERS: '/admin/order-inventory',


  BOS_STORES: '/admin/stores',


  SALES_INSIGHTS: '/admin/sales-performance',


  STORE_DEVICES: '/admin/device-management',


  LOYALTY_SCHEMES: '/admin/loyalty-program',


  STORE_CLUSTERS: '/admin/cluster-management',


  PRICE_PLANS: '/admin/pricing',


  CAFE_RECIPES: '/admin/recipe-management',


  PRODUCT_SKUS: '/admin/sku-management',


  CENTRAL_VENDORS: '/admin/vendor-supplier',


  HQ_USERS: '/admin/user-management',


  STORE_MASTERS: '/admin/store-master',


  DEMO_FORM_TESTINGS: '/admin/demo-form-listing',


  QA_COMPREHENSIVE_FIELD_COVERAGE20261105S: '/admin/qa-field-coverage-20261105',

  VENDOR_MASTERS: '/admin/vendor-masters',


  MATERIALS: '/admin/materials',


  SHIFT_MASTERS: '/admin/shift-masters',


  IMAGE_LIBRARIES: '/admin/image-libraries',


  RO_OWNERSHIP_TYPES: '/admin/ro-ownership-types',


  RO_TYPES: '/admin/ro-types',


  MENU_CARDS: '/admin/menu-cards',


  SKUS: '/admin/skus',


  CITIES: '/admin/cities',


  DISTRICTS: '/admin/districts',


  STATES: '/admin/states',

} as const;

export type MenuRouteValue = (typeof MenuRoute)[keyof typeof MenuRoute];
