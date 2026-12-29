/* eslint-disable react-refresh/only-export-components -- router config file: mixes lazy() component
   refs and JSX with the exported route tree data, it is not meant to be an HMR boundary */
import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { LoadingState } from '@/app/LoadingState'
import ErrorBoundary from '@/app/ErrorBoundary'
import { PublicLayout } from '@/layouts/PublicLayout'
import { ProtectedLayout } from '@/layouts/ProtectedLayout'
import { ProtectedRoute } from '@/auth/guards'
import { ROUTES } from '@/constants/routes'
import LoginPage from '@/views/LoginPage'
import LogoutPage from '@/views/LogoutPage'
import { RoutePermissionGuard } from '@/auth/guards'

const NotFoundPage = lazy(() => import('@/views/NotFoundPage'))
const UnauthorizedPage = lazy(() => import('@/views/UnauthorizedPage'))
const DashboardPage = lazy(() => import('@/views/DashboardPage'))
const UserListPage = lazy(() => import('@/features/users/pages/UserListPage'))
const UserViewPage = lazy(() => import('@/features/users/pages/UserViewPage'))
// hygen:lazy-imports (do not remove — new module page imports are injected after this line)
const OpsReportListPage = lazy(() => import('@/features/ops-reports/pages/OpsReportListPage'))
const OpsReportViewPage = lazy(() => import('@/features/ops-reports/pages/OpsReportViewPage'))
const OpsReportCreatePage = lazy(() => import('@/features/ops-reports/pages/OpsReportCreatePage'))
const OpsReportEditPage = lazy(() => import('@/features/ops-reports/pages/OpsReportEditPage'))

const ShiftRosterListPage = lazy(() => import('@/features/shift-rosters/pages/ShiftRosterListPage'))
const ShiftRosterViewPage = lazy(() => import('@/features/shift-rosters/pages/ShiftRosterViewPage'))
const ShiftRosterCreatePage = lazy(() => import('@/features/shift-rosters/pages/ShiftRosterCreatePage'))
const ShiftRosterEditPage = lazy(() => import('@/features/shift-rosters/pages/ShiftRosterEditPage'))

const LocalCampaignListPage = lazy(() => import('@/features/local-campaigns/pages/LocalCampaignListPage'))
const LocalCampaignViewPage = lazy(() => import('@/features/local-campaigns/pages/LocalCampaignViewPage'))
const LocalCampaignCreatePage = lazy(() => import('@/features/local-campaigns/pages/LocalCampaignCreatePage'))
const LocalCampaignEditPage = lazy(() => import('@/features/local-campaigns/pages/LocalCampaignEditPage'))

const StoreStaffAccountListPage = lazy(() => import('@/features/store-staff-accounts/pages/StoreStaffAccountListPage'))
const StoreStaffAccountViewPage = lazy(() => import('@/features/store-staff-accounts/pages/StoreStaffAccountViewPage'))
const StoreStaffAccountCreatePage = lazy(() => import('@/features/store-staff-accounts/pages/StoreStaffAccountCreatePage'))
const StoreStaffAccountEditPage = lazy(() => import('@/features/store-staff-accounts/pages/StoreStaffAccountEditPage'))

const StockOrderListPage = lazy(() => import('@/features/stock-orders/pages/StockOrderListPage'))
const StockOrderViewPage = lazy(() => import('@/features/stock-orders/pages/StockOrderViewPage'))
const StockOrderCreatePage = lazy(() => import('@/features/stock-orders/pages/StockOrderCreatePage'))
const StockOrderEditPage = lazy(() => import('@/features/stock-orders/pages/StockOrderEditPage'))

const BosStoreListPage = lazy(() => import('@/features/bos-stores/pages/BosStoreListPage'))
const BosStoreViewPage = lazy(() => import('@/features/bos-stores/pages/BosStoreViewPage'))
const BosStoreCreatePage = lazy(() => import('@/features/bos-stores/pages/BosStoreCreatePage'))
const BosStoreEditPage = lazy(() => import('@/features/bos-stores/pages/BosStoreEditPage'))

const SalesInsightListPage = lazy(() => import('@/features/sales-insights/pages/SalesInsightListPage'))
const SalesInsightViewPage = lazy(() => import('@/features/sales-insights/pages/SalesInsightViewPage'))
const SalesInsightCreatePage = lazy(() => import('@/features/sales-insights/pages/SalesInsightCreatePage'))
const SalesInsightEditPage = lazy(() => import('@/features/sales-insights/pages/SalesInsightEditPage'))

const StoreDeviceListPage = lazy(() => import('@/features/store-devices/pages/StoreDeviceListPage'))
const StoreDeviceViewPage = lazy(() => import('@/features/store-devices/pages/StoreDeviceViewPage'))
const StoreDeviceCreatePage = lazy(() => import('@/features/store-devices/pages/StoreDeviceCreatePage'))
const StoreDeviceEditPage = lazy(() => import('@/features/store-devices/pages/StoreDeviceEditPage'))

const LoyaltySchemeListPage = lazy(() => import('@/features/loyalty-schemes/pages/LoyaltySchemeListPage'))
const LoyaltySchemeViewPage = lazy(() => import('@/features/loyalty-schemes/pages/LoyaltySchemeViewPage'))
const LoyaltySchemeCreatePage = lazy(() => import('@/features/loyalty-schemes/pages/LoyaltySchemeCreatePage'))
const LoyaltySchemeEditPage = lazy(() => import('@/features/loyalty-schemes/pages/LoyaltySchemeEditPage'))

const StoreClusterListPage = lazy(() => import('@/features/store-clusters/pages/StoreClusterListPage'))
const StoreClusterViewPage = lazy(() => import('@/features/store-clusters/pages/StoreClusterViewPage'))
const StoreClusterCreatePage = lazy(() => import('@/features/store-clusters/pages/StoreClusterCreatePage'))
const StoreClusterEditPage = lazy(() => import('@/features/store-clusters/pages/StoreClusterEditPage'))

const PricePlanListPage = lazy(() => import('@/features/price-plans/pages/PricePlanListPage'))
const PricePlanViewPage = lazy(() => import('@/features/price-plans/pages/PricePlanViewPage'))
const PricePlanCreatePage = lazy(() => import('@/features/price-plans/pages/PricePlanCreatePage'))
const PricePlanEditPage = lazy(() => import('@/features/price-plans/pages/PricePlanEditPage'))

const CafeRecipeListPage = lazy(() => import('@/features/cafe-recipes/pages/CafeRecipeListPage'))
const CafeRecipeViewPage = lazy(() => import('@/features/cafe-recipes/pages/CafeRecipeViewPage'))
const CafeRecipeCreatePage = lazy(() => import('@/features/cafe-recipes/pages/CafeRecipeCreatePage'))
const CafeRecipeEditPage = lazy(() => import('@/features/cafe-recipes/pages/CafeRecipeEditPage'))

const ProductSkuListPage = lazy(() => import('@/features/product-skus/pages/ProductSkuListPage'))
const ProductSkuViewPage = lazy(() => import('@/features/product-skus/pages/ProductSkuViewPage'))
const ProductSkuCreatePage = lazy(() => import('@/features/product-skus/pages/ProductSkuCreatePage'))
const ProductSkuEditPage = lazy(() => import('@/features/product-skus/pages/ProductSkuEditPage'))

const CentralVendorListPage = lazy(() => import('@/features/central-vendors/pages/CentralVendorListPage'))
const CentralVendorViewPage = lazy(() => import('@/features/central-vendors/pages/CentralVendorViewPage'))
const CentralVendorCreatePage = lazy(() => import('@/features/central-vendors/pages/CentralVendorCreatePage'))
const CentralVendorEditPage = lazy(() => import('@/features/central-vendors/pages/CentralVendorEditPage'))

const HqUserListPage = lazy(() => import('@/features/hq-users/pages/HqUserListPage'))
const HqUserViewPage = lazy(() => import('@/features/hq-users/pages/HqUserViewPage'))
const HqUserCreatePage = lazy(() => import('@/features/hq-users/pages/HqUserCreatePage'))
const HqUserEditPage = lazy(() => import('@/features/hq-users/pages/HqUserEditPage'))

const StoreMasterListPage = lazy(() => import('@/features/store-masters/pages/StoreMasterListPage'))
const StoreMasterViewPage = lazy(() => import('@/features/store-masters/pages/StoreMasterViewPage'))
const StoreMasterCreatePage = lazy(() => import('@/features/store-masters/pages/StoreMasterCreatePage'))
const StoreMasterEditPage = lazy(() => import('@/features/store-masters/pages/StoreMasterEditPage'))

const DemoFormTestingListPage = lazy(() => import('@/features/demo-form-testings/pages/DemoFormTestingListPage'))
const DemoFormTestingViewPage = lazy(() => import('@/features/demo-form-testings/pages/DemoFormTestingViewPage'))
const DemoFormTestingCreatePage = lazy(() => import('@/features/demo-form-testings/pages/DemoFormTestingCreatePage'))
const DemoFormTestingEditPage = lazy(() => import('@/features/demo-form-testings/pages/DemoFormTestingEditPage'))

const QaComprehensiveFieldCoverage20261105ListPage = lazy(() => import('@/features/qa-comprehensive-field-coverage20261105s/pages/QaComprehensiveFieldCoverage20261105ListPage'))
const QaComprehensiveFieldCoverage20261105ViewPage = lazy(() => import('@/features/qa-comprehensive-field-coverage20261105s/pages/QaComprehensiveFieldCoverage20261105ViewPage'))
const QaComprehensiveFieldCoverage20261105CreatePage = lazy(() => import('@/features/qa-comprehensive-field-coverage20261105s/pages/QaComprehensiveFieldCoverage20261105CreatePage'))
const QaComprehensiveFieldCoverage20261105EditPage = lazy(() => import('@/features/qa-comprehensive-field-coverage20261105s/pages/QaComprehensiveFieldCoverage20261105EditPage'))

const LoginHistoryListPage = lazy(() => import('@/features/login-histories/pages/LoginHistoryListPage'))
const FormBuilderDashboardPage = lazy(() => import('@/features/admin-form-builder/dashboard/DashboardPage'))
const FormBuilderInputTypesPage = lazy(() => import('@/features/admin-form-builder/input-types/InputTypesPage'))
const FormBuilderValidationsPage = lazy(() => import('@/features/admin-form-builder/validations/ValidationsPage'))
const FormBuilderJsEventsPage = lazy(() => import('@/features/admin-form-builder/js-events/JsEventsPage'))
const FormBuilderFormsPage = lazy(() => import('@/features/admin-form-builder/forms/FormsPage'))
const PublishedFormPage = lazy(() => import('@/features/published-forms/pages/PublishedFormPage'))

const CityListPage = lazy(() => import('@/features/cities/pages/CityListPage'))
const CityViewPage = lazy(() => import('@/features/cities/pages/CityViewPage'))

const DistrictListPage = lazy(() => import('@/features/districts/pages/DistrictListPage'))
const DistrictViewPage = lazy(() => import('@/features/districts/pages/DistrictViewPage'))

const StateListPage = lazy(() => import('@/features/states/pages/StateListPage'))
const StateViewPage = lazy(() => import('@/features/states/pages/StateViewPage'))

const BranchListPage = lazy(() => import('@/features/branches/pages/BranchListPage'))
const BranchViewPage = lazy(() => import('@/features/branches/pages/BranchViewPage'))
const BranchVendorAssignmentPage = lazy(() => import('@/features/branches/pages/BranchVendorAssignmentPage'))

const MenuListPage = lazy(() => import('@/features/menus/pages/MenuListPage'))
const MenuViewPage = lazy(() => import('@/features/menus/pages/MenuViewPage'))

const RoleListPage = lazy(() => import('@/features/roles/pages/RoleListPage'))
const RoleViewPage = lazy(() => import('@/features/roles/pages/RoleViewPage'))

// Hand-built, not hygen-generated — see _templates/module/new/README.md for why.
const RolePermissionsPage = lazy(() => import('@/features/role-permissions/pages/RolePermissionsPage'))

const withSuspense = (element: ReactNode) => (
  <Suspense fallback={<LoadingState />}>
    <ErrorBoundary>{element}</ErrorBoundary>
  </Suspense>
)

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Navigate to={ROUTES.dashboard} replace />,
  },
  {
    path: '/admin',
    element: <PublicLayout />,
    children: [
      {
        path: 'login',
        element: withSuspense(<LoginPage />),
      },
      {
        path: 'logout',
        element: withSuspense(<LogoutPage />),
      },
    ],
  },
  {
    path: '/unauthorized',
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: withSuspense(<UnauthorizedPage />),
      },
    ],
  },
  {
    path: '/forms/:formId',
    element: withSuspense(<PublishedFormPage />),
  },
  {
    path: '/admin',
    element: <ProtectedRoute />,
    children: [
      {
        element: <ProtectedLayout />,
        children: [
          {
            index: true,
            element: <Navigate to={ROUTES.dashboard} replace />,
          },
          {
            path: 'dashboard',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.dashboard} action="view">
                <DashboardPage />
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'form-builder/dashboard',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.formBuilder} action="view">
                <FormBuilderDashboardPage />
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'form-builder/input-types',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.formBuilder} action="view">
                <RoutePermissionGuard route={ROUTES.formBuilderInputTypes} action="view">
                  <FormBuilderInputTypesPage />
                </RoutePermissionGuard>
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'form-builder/validations',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.formBuilder} action="view">
                <RoutePermissionGuard route={ROUTES.formBuilderValidations} action="view">
                  <FormBuilderValidationsPage />
                </RoutePermissionGuard>
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'form-builder/js-events',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.formBuilder} action="view">
                <FormBuilderJsEventsPage />
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'form-builder/forms',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.formBuilder} action="view">
                <RoutePermissionGuard route={ROUTES.formBuilderForms} action="view">
                  <FormBuilderFormsPage />
                </RoutePermissionGuard>
              </RoutePermissionGuard>,
            ),
          },
          {
            path: 'users',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.users} action="view">
                    <UserListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.users} action="view">
                    <UserViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },
          // hygen:feature-routes (do not remove — new module route blocks are injected after this line)
          {
            path: 'reporting',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.opsReports} action="view">
                    <OpsReportListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.opsReports} action="add">
                    <OpsReportCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.opsReports} action="edit">
                    <OpsReportEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.opsReports} action="view">
                    <OpsReportViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'staff-shift',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.shiftRosters} action="view">
                    <ShiftRosterListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.shiftRosters} action="add">
                    <ShiftRosterCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.shiftRosters} action="edit">
                    <ShiftRosterEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.shiftRosters} action="view">
                    <ShiftRosterViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'local-loyalty',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.localCampaigns} action="view">
                    <LocalCampaignListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.localCampaigns} action="add">
                    <LocalCampaignCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.localCampaigns} action="edit">
                    <LocalCampaignEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.localCampaigns} action="view">
                    <LocalCampaignViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'store-user-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeStaffAccounts} action="view">
                    <StoreStaffAccountListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeStaffAccounts} action="add">
                    <StoreStaffAccountCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeStaffAccounts} action="edit">
                    <StoreStaffAccountEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeStaffAccounts} action="view">
                    <StoreStaffAccountViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'order-inventory',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.stockOrders} action="view">
                    <StockOrderListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.stockOrders} action="add">
                    <StockOrderCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.stockOrders} action="edit">
                    <StockOrderEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.stockOrders} action="view">
                    <StockOrderViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'stores',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.bosStores} action="view">
                    <BosStoreListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.bosStores} action="add">
                    <BosStoreCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.bosStores} action="edit">
                    <BosStoreEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.bosStores} action="view">
                    <BosStoreViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'sales-performance',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.salesInsights} action="view">
                    <SalesInsightListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.salesInsights} action="add">
                    <SalesInsightCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.salesInsights} action="edit">
                    <SalesInsightEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.salesInsights} action="view">
                    <SalesInsightViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'device-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeDevices} action="view">
                    <StoreDeviceListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeDevices} action="add">
                    <StoreDeviceCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeDevices} action="edit">
                    <StoreDeviceEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeDevices} action="view">
                    <StoreDeviceViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'loyalty-program',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.loyaltySchemes} action="view">
                    <LoyaltySchemeListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.loyaltySchemes} action="add">
                    <LoyaltySchemeCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.loyaltySchemes} action="edit">
                    <LoyaltySchemeEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.loyaltySchemes} action="view">
                    <LoyaltySchemeViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'cluster-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeClusters} action="view">
                    <StoreClusterListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeClusters} action="add">
                    <StoreClusterCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeClusters} action="edit">
                    <StoreClusterEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeClusters} action="view">
                    <StoreClusterViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'pricing',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.pricePlans} action="view">
                    <PricePlanListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.pricePlans} action="add">
                    <PricePlanCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.pricePlans} action="edit">
                    <PricePlanEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.pricePlans} action="view">
                    <PricePlanViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'recipe-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cafeRecipes} action="view">
                    <CafeRecipeListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cafeRecipes} action="add">
                    <CafeRecipeCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cafeRecipes} action="edit">
                    <CafeRecipeEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cafeRecipes} action="view">
                    <CafeRecipeViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'sku-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.productSkus} action="view">
                    <ProductSkuListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.productSkus} action="add">
                    <ProductSkuCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.productSkus} action="edit">
                    <ProductSkuEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.productSkus} action="view">
                    <ProductSkuViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'vendor-supplier',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.centralVendors} action="view">
                    <CentralVendorListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.centralVendors} action="add">
                    <CentralVendorCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.centralVendors} action="edit">
                    <CentralVendorEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.centralVendors} action="view">
                    <CentralVendorViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'user-management',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.hqUsers} action="view">
                    <HqUserListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.hqUsers} action="add">
                    <HqUserCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.hqUsers} action="edit">
                    <HqUserEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.hqUsers} action="view">
                    <HqUserViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'store-master',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeMasters} action="view">
                    <StoreMasterListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeMasters} action="add">
                    <StoreMasterCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeMasters} action="edit">
                    <StoreMasterEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.storeMasters} action="view">
                    <StoreMasterViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'demo-form-listing',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.demoFormTestings} action="view">
                    <DemoFormTestingListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.demoFormTestings} action="add">
                    <DemoFormTestingCreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.demoFormTestings} action="edit">
                    <DemoFormTestingEditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.demoFormTestings} action="view">
                    <DemoFormTestingViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'qa-field-coverage-20261105',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.qaComprehensiveFieldCoverage20261105s} action="view">
                    <QaComprehensiveFieldCoverage20261105ListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'create',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.qaComprehensiveFieldCoverage20261105s} action="add">
                    <QaComprehensiveFieldCoverage20261105CreatePage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: 'edit/:id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.qaComprehensiveFieldCoverage20261105s} action="edit">
                    <QaComprehensiveFieldCoverage20261105EditPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.qaComprehensiveFieldCoverage20261105s} action="view">
                    <QaComprehensiveFieldCoverage20261105ViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },


          {
            path: 'login-history',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.loginHistories} action="view">
                    <LoginHistoryListPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'cities',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cities} action="view">
                    <CityListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.cities} action="view">
                    <CityViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'districts',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.districts} action="view">
                    <DistrictListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.districts} action="view">
                    <DistrictViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'states',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.states} action="view">
                    <StateListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.states} action="view">
                    <StateViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'branches',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.branches} action="view">
                    <BranchListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.branches} action="view">
                    <BranchViewPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id/assign-vendor',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.branches} action="edit">
                    <BranchVendorAssignmentPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'menus',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.menus} action="view">
                    <MenuListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.menus} action="view">
                    <MenuViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'roles',
            children: [
              {
                index: true,
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.roles} action="view">
                    <RoleListPage />
                  </RoutePermissionGuard>,
                ),
              },
              {
                path: ':id',
                element: withSuspense(
                  <RoutePermissionGuard route={ROUTES.roles} action="view">
                    <RoleViewPage />
                  </RoutePermissionGuard>,
                ),
              },
            ],
          },

          {
            path: 'rbac-permissions',
            element: withSuspense(
              <RoutePermissionGuard route={ROUTES.rolePermissions} action="view">
                <RolePermissionsPage />
              </RoutePermissionGuard>,
            ),
          },

        ],
      },
    ],
  },
  {
    path: '*',
    element: withSuspense(<NotFoundPage />),
  },
]
