/**
 * Approval Engine Enums
 *
 * Owned by the approval feature module. Application code should keep importing
 * them via `@application/constants`, which re-exports this module.
 */

/** Approval workflow action (formerly @prisma/client enum). */
export enum ApprovalAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

/** Approval request lifecycle status. */
export enum ApprovalRequestStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED',
}

/** Per-step approval status. */
export enum ApprovalStepStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
  SKIPPED = 'SKIPPED',
  DELEGATED = 'DELEGATED',
}

/** Sequential vs parallel approval routing. */
export enum ApprovalMode {
  SEQUENTIAL = 'SEQUENTIAL',
  PARALLEL = 'PARALLEL',
}

/** How an approver is resolved for a policy step. */
export enum ApproverType {
  ROLE = 'ROLE',
  USER = 'USER',
  MENU_PERMISSION = 'MENU_PERMISSION',
}

export enum ApprovalEntityType {

  OPS_REPORT = 'OPS_REPORT',


  SHIFT_ROSTER = 'SHIFT_ROSTER',


  LOCAL_CAMPAIGN = 'LOCAL_CAMPAIGN',


  STORE_STAFF_ACCOUNT = 'STORE_STAFF_ACCOUNT',


  STOCK_ORDER = 'STOCK_ORDER',


  BOS_STORE = 'BOS_STORE',


  SALES_INSIGHT = 'SALES_INSIGHT',


  STORE_DEVICE = 'STORE_DEVICE',


  LOYALTY_SCHEME = 'LOYALTY_SCHEME',


  STORE_CLUSTER = 'STORE_CLUSTER',


  PRICE_PLAN = 'PRICE_PLAN',


  CAFE_RECIPE = 'CAFE_RECIPE',


  PRODUCT_SKU = 'PRODUCT_SKU',


  CENTRAL_VENDOR = 'CENTRAL_VENDOR',


  HQ_USER = 'HQ_USER',


  STORE_MASTER = 'STORE_MASTER',


  DEMO_FORM_TESTING = 'DEMO_FORM_TESTING',


  QA_COMPREHENSIVE_FIELD_COVERAGE20261105 = 'QA_COMPREHENSIVE_FIELD_COVERAGE20261105',


  QA_INPUT_TEST_ONE = 'QA_INPUT_TEST_ONE',


  LIBRARY_MANAGEMENT = 'LIBRARY_MANAGEMENT',


  FAMILY_INFORMATION = 'FAMILY_INFORMATION',


  STAFF_MANAGEMENT = 'STAFF_MANAGEMENT',


  USER_MANAGEMENT = 'USER_MANAGEMENT',


  INVENTORY = 'INVENTORY',


  ASSETS = 'ASSETS',


  ASSET_TYPE = 'ASSET_TYPE',


  WASTE_MASTER = 'WASTE_MASTER',


  VENDOR_MASTER = 'VENDOR_MASTER',

  VENDOR_ASSIGNMENT = 'VENDOR_ASSIGNMENT',

  BRANCH_VENDOR_ASSIGNMENT = 'BRANCH_VENDOR_ASSIGNMENT',


  MATERIAL = 'MATERIAL',

  MATERIAL_REQUEST_BRANCH = 'MATERIAL_REQUEST_BRANCH',


  SHIFT_MASTER = 'SHIFT_MASTER',


  IMAGE_LIBRARY = 'IMAGE_LIBRARY',


  CUSTOMER = 'CUSTOMER',


  RO_OWNERSHIP_TYPE = 'RO_OWNERSHIP_TYPE',


  RO_TYPES = 'RO_TYPES',


  RECIPE = 'RECIPE',


  MENU_CARD = 'MENU_CARD',


  SKU = 'SKU',

  DEFAULT_RECIPE_MASTER = 'DEFAULT_RECIPE_MASTER',

  CITY = 'CITY',

  DISTRICT = 'DISTRICT',

  STATE = 'STATE',

  CATEGORY = 'CATEGORY',

  USER = 'USER',
  BRANCH = 'BRANCH',
  MENU = 'MENU',
  ROLE = 'ROLE',
}

export enum ApprovalAuditEvent {
  SUBMITTED = 'SUBMITTED',
  AUTO_APPROVED = 'AUTO_APPROVED',
  STEP_APPROVED = 'STEP_APPROVED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED',
  APPLIED = 'APPLIED',
}

export const APPROVAL_STORAGE_STRATEGY = {
  HYBRID: 'hybrid',
  FULL_SNAPSHOT: 'full_snapshot',
  CHANGED_FIELDS: 'changed_fields',
} as const;

/** Postgres row lifecycle for maker-checker hybrid storage. */
export enum RecordApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}
