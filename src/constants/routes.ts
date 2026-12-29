export const ROUTES = {
  home: '/',
  publishedForm: (formId: string) => `/forms/${encodeURIComponent(formId)}`,
  login: '/admin/login',
  logout: '/admin/logout',
  unauthorized: '/unauthorized',
  app: '/admin',
  dashboard: '/admin/dashboard',
  formBuilder: '/admin/form-builder/dashboard',
  formBuilderInputTypes: '/admin/form-builder/input-types',
  formBuilderJsEvents: '/admin/form-builder/js-events',
  formBuilderValidations: '/admin/form-builder/validations',
  formBuilderForms: '/admin/form-builder/forms',
  users: '/admin/users',
  userDetail: (id: string) => `/admin/users/${id}`,
  // hygen:routes (do not remove — new module routes are injected after this line)
  opsReports: '/admin/reporting',
  opsReportDetail: (id: string) => `/admin/reporting/${id}`,
  opsReportCreate: '/admin/reporting/create',
  opsReportEdit: (id: string) => `/admin/reporting/edit/${id}`,

  shiftRosters: '/admin/staff-shift',
  shiftRosterDetail: (id: string) => `/admin/staff-shift/${id}`,
  shiftRosterCreate: '/admin/staff-shift/create',
  shiftRosterEdit: (id: string) => `/admin/staff-shift/edit/${id}`,

  localCampaigns: '/admin/local-loyalty',
  localCampaignDetail: (id: string) => `/admin/local-loyalty/${id}`,
  localCampaignCreate: '/admin/local-loyalty/create',
  localCampaignEdit: (id: string) => `/admin/local-loyalty/edit/${id}`,

  storeStaffAccounts: '/admin/store-user-management',
  storeStaffAccountDetail: (id: string) => `/admin/store-user-management/${id}`,
  storeStaffAccountCreate: '/admin/store-user-management/create',
  storeStaffAccountEdit: (id: string) => `/admin/store-user-management/edit/${id}`,

  stockOrders: '/admin/order-inventory',
  stockOrderDetail: (id: string) => `/admin/order-inventory/${id}`,
  stockOrderCreate: '/admin/order-inventory/create',
  stockOrderEdit: (id: string) => `/admin/order-inventory/edit/${id}`,

  bosStores: '/admin/stores',
  bosStoreDetail: (id: string) => `/admin/stores/${id}`,
  bosStoreCreate: '/admin/stores/create',
  bosStoreEdit: (id: string) => `/admin/stores/edit/${id}`,

  salesInsights: '/admin/sales-performance',
  salesInsightDetail: (id: string) => `/admin/sales-performance/${id}`,
  salesInsightCreate: '/admin/sales-performance/create',
  salesInsightEdit: (id: string) => `/admin/sales-performance/edit/${id}`,

  storeDevices: '/admin/device-management',
  storeDeviceDetail: (id: string) => `/admin/device-management/${id}`,
  storeDeviceCreate: '/admin/device-management/create',
  storeDeviceEdit: (id: string) => `/admin/device-management/edit/${id}`,

  loyaltySchemes: '/admin/loyalty-program',
  loyaltySchemeDetail: (id: string) => `/admin/loyalty-program/${id}`,
  loyaltySchemeCreate: '/admin/loyalty-program/create',
  loyaltySchemeEdit: (id: string) => `/admin/loyalty-program/edit/${id}`,

  storeClusters: '/admin/cluster-management',
  storeClusterDetail: (id: string) => `/admin/cluster-management/${id}`,
  storeClusterCreate: '/admin/cluster-management/create',
  storeClusterEdit: (id: string) => `/admin/cluster-management/edit/${id}`,

  pricePlans: '/admin/pricing',
  pricePlanDetail: (id: string) => `/admin/pricing/${id}`,
  pricePlanCreate: '/admin/pricing/create',
  pricePlanEdit: (id: string) => `/admin/pricing/edit/${id}`,

  cafeRecipes: '/admin/recipe-management',
  cafeRecipeDetail: (id: string) => `/admin/recipe-management/${id}`,
  cafeRecipeCreate: '/admin/recipe-management/create',
  cafeRecipeEdit: (id: string) => `/admin/recipe-management/edit/${id}`,

  productSkus: '/admin/sku-management',
  productSkuDetail: (id: string) => `/admin/sku-management/${id}`,
  productSkuCreate: '/admin/sku-management/create',
  productSkuEdit: (id: string) => `/admin/sku-management/edit/${id}`,

  centralVendors: '/admin/vendor-supplier',
  centralVendorDetail: (id: string) => `/admin/vendor-supplier/${id}`,
  centralVendorCreate: '/admin/vendor-supplier/create',
  centralVendorEdit: (id: string) => `/admin/vendor-supplier/edit/${id}`,

  hqUsers: '/admin/user-management',
  hqUserDetail: (id: string) => `/admin/user-management/${id}`,
  hqUserCreate: '/admin/user-management/create',
  hqUserEdit: (id: string) => `/admin/user-management/edit/${id}`,

  storeMasters: '/admin/store-master',
  storeMasterDetail: (id: string) => `/admin/store-master/${id}`,
  storeMasterCreate: '/admin/store-master/create',
  storeMasterEdit: (id: string) => `/admin/store-master/edit/${id}`,

  demoFormTestings: '/admin/demo-form-listing',
  demoFormTestingDetail: (id: string) => `/admin/demo-form-listing/${id}`,
  demoFormTestingCreate: '/admin/demo-form-listing/create',
  demoFormTestingEdit: (id: string) => `/admin/demo-form-listing/edit/${id}`,

  qaComprehensiveFieldCoverage20261105s: '/admin/qa-field-coverage-20261105',
  qaComprehensiveFieldCoverage20261105Detail: (id: string) => `/admin/qa-field-coverage-20261105/${id}`,
  qaComprehensiveFieldCoverage20261105Create: '/admin/qa-field-coverage-20261105/create',
  qaComprehensiveFieldCoverage20261105Edit: (id: string) => `/admin/qa-field-coverage-20261105/edit/${id}`,

  loginHistories: '/admin/login-history',

  cities: '/admin/cities',
  cityDetail: (id: string) => `/admin/cities/${id}`,

  districts: '/admin/districts',
  districtDetail: (id: string) => `/admin/districts/${id}`,

  states: '/admin/states',
  stateDetail: (id: string) => `/admin/states/${id}`,

  branches: '/admin/branches',
  branchDetail: (id: string) => `/admin/branches/${id}`,
  branchVendorAssign: (id: string) => `/admin/branches/${id}/assign-vendor`,

  menus: '/admin/menus',
  menuDetail: (id: string) => `/admin/menus/${id}`,

  roles: '/admin/roles',
  roleDetail: (id: string) => `/admin/roles/${id}`,

  // Hand-built page (not hygen-generated — see the module generator README for why this
  // doesn't fit the CRUD-module shape). Gated by RoutePermissionGuard, not PermissionGuard —
  // this string must exactly match the real backend's configured Menu.route for this page
  // (confirmed via a real GET /permissions/me response), not just the app's own URL structure,
  // since it's used as the lookup key into the route-permission map, not just for navigation.
  rolePermissions: '/admin/rbac-permissions',

} as const
