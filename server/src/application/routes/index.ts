import { Router, Request, Response } from 'express';

import authRoutes from './auth.routes';
import branchMasterRoutes from './branch-master.routes';
import branchMenuCardRoutes from './branch-menu-card.routes';
import userRoutes from './user.routes';
import fileUploadRoutes from './file-upload.routes';
import menuRoutes from './menu.routes';
import metricsRoutes from './metrics.routes';
import permissionRoutes from './permission.routes';
import approvalRoutes from './approval.routes';
import roleRoutes from './role.routes';
import customCryptoRoutes from './custom-crypto.routes';
import formMasterRoutes from './form-master.routes';
import dynamicFormBuilderRoutes from './dynamic-form-builder.routes';
// HYGEN_IMPORTS
import opsReportRoutes from './ops-report.routes';

import shiftRosterRoutes from './shift-roster.routes';

import localCampaignRoutes from './local-campaign.routes';

import storeStaffAccountRoutes from './store-staff-account.routes';

import stockOrderRoutes from './stock-order.routes';

import bosStoreRoutes from './bos-store.routes';

import salesInsightRoutes from './sales-insight.routes';

import storeDeviceRoutes from './store-device.routes';

import loyaltySchemeRoutes from './loyalty-scheme.routes';

import storeClusterRoutes from './store-cluster.routes';

import pricePlanRoutes from './price-plan.routes';

import cafeRecipeRoutes from './cafe-recipe.routes';

import productSkuRoutes from './product-sku.routes';

import centralVendorRoutes from './central-vendor.routes';

import hqUserRoutes from './hq-user.routes';

import storeMasterRoutes from './store-master.routes';

import demoFormTestingRoutes from './demo-form-testing.routes';

import qaComprehensiveFieldCoverage20261105Routes from './qa-comprehensive-field-coverage20261105.routes';

import vendorMasterRoutes from './vendor-master.routes';

import materialRoutes from './material.routes';

import shiftMasterRoutes from './shift-master.routes';

import imageLibraryRoutes from './image-library.routes';

import roOwnershipTypeRoutes from './ro-ownership-type.routes';

import roTypesRoutes from './ro-types.routes';

import menuCardMasterRoutes from './menu-card-master.routes';

import skuMasterRoutes from './sku-master.routes';

import cityMasterRoutes from './city-master.routes';

import districtMasterRoutes from './district-master.routes';

import stateMasterRoutes from './state-master.routes';
import loginHistoryRoutes from './login-history.routes';


import { config } from '@/config';

const router = Router();

/**
 * Root API route
 */
router.get('/', (_req: Request, res: Response) => {
  res.sendSuccess(
    {
      version: '1.0.0',
      endpoints: {
        auth: '/auth',
        branches: '/branches',
        branch: '/branch',
        users: '/users',
        files: '/files',
        menus: '/menus',
        permissions: '/permissions',
        approvals: '/approval-requests',
        roles: '/roles',
        customCrypto: '/custom-crypto',
        forms: '/forms',
        inputTypes: '/input-types',
        validations: '/validations',
        submissions: '/submissions',
        auditLogs: '/audit-logs',
        // HYGEN_ENDPOINTS

        'ops-reports': '/ops-reports',


        'shift-rosters': '/shift-rosters',


        'local-campaigns': '/local-campaigns',


        'store-staff-accounts': '/store-staff-accounts',


        'stock-orders': '/stock-orders',


        'bos-stores': '/bos-stores',


        'sales-insights': '/sales-insights',


        'store-devices': '/store-devices',


        'loyalty-schemes': '/loyalty-schemes',


        'store-clusters': '/store-clusters',


        'price-plans': '/price-plans',


        'cafe-recipes': '/cafe-recipes',


        'product-skus': '/product-skus',


        'central-vendors': '/central-vendors',


        'hq-users': '/hq-users',


        'store-masters': '/store-masters',


        'demo-form-testings': '/demo-form-testings',


        'qa-comprehensive-field-coverage20261105s': '/qa-comprehensive-field-coverage20261105s',





        'vendor-masters': '/vendor-masters',

        'materials': '/materials',

        'shift-masters': '/shift-masters',

        'image-libraries': '/image-libraries',

        'ro-ownership-types': '/ro-ownership-types',


        'ro-types': '/ro-types',

        'menu-cards': '/menu-cards',

        'skus': '/skus',

        'cities': '/cities',

        'districts': '/districts',

        'states': '/states',

        'login-history': '/login-history',


      },
    },
    'Welcome to MVC API'
  );
});

/**
 * Authentication routes
 */
router.use('/auth', authRoutes);

/**
 * Branch Master routes
 */
router.use('/branches', branchMasterRoutes);
/**
 * Branch menu card route (logged-in user's first branch)
 */
router.use('/branch', branchMenuCardRoutes);
/**
 * User routes
 */
router.use('/users', userRoutes);

/**
 * File Upload routes
 */
router.use('/files', fileUploadRoutes);

/**
 * Menu routes
 */
router.use('/menus', menuRoutes);

/**
 * Permission routes
 */
router.use('/permissions', permissionRoutes);

/**
 * Approval workflow routes
 */
router.use('/approval-requests', approvalRoutes);

/**
 * Role routes
 */
router.use('/roles', roleRoutes);

/**
 * Custom crypto routes (encrypt/decrypt request and response)
 */
router.use('/custom-crypto', customCryptoRoutes);

/**
 * Dynamic form-builder APIs precede the legacy static-form lookup.
 */
router.use('/', dynamicFormBuilderRoutes);

/**
 * Legacy stored JSON form lookup (`?request_data=...`).
 */
router.use('/forms', formMasterRoutes);

// HYGEN_ROUTES_USE

/**
 * OpsReports routes
 */
router.use('/ops-reports', opsReportRoutes);


/**
 * ShiftRosters routes
 */
router.use('/shift-rosters', shiftRosterRoutes);


/**
 * LocalCampaigns routes
 */
router.use('/local-campaigns', localCampaignRoutes);


/**
 * StoreStaffAccounts routes
 */
router.use('/store-staff-accounts', storeStaffAccountRoutes);


/**
 * StockOrders routes
 */
router.use('/stock-orders', stockOrderRoutes);


/**
 * BosStores routes
 */
router.use('/bos-stores', bosStoreRoutes);


/**
 * SalesInsights routes
 */
router.use('/sales-insights', salesInsightRoutes);


/**
 * StoreDevices routes
 */
router.use('/store-devices', storeDeviceRoutes);


/**
 * LoyaltySchemes routes
 */
router.use('/loyalty-schemes', loyaltySchemeRoutes);


/**
 * StoreClusters routes
 */
router.use('/store-clusters', storeClusterRoutes);


/**
 * PricePlans routes
 */
router.use('/price-plans', pricePlanRoutes);


/**
 * CafeRecipes routes
 */
router.use('/cafe-recipes', cafeRecipeRoutes);


/**
 * ProductSkus routes
 */
router.use('/product-skus', productSkuRoutes);


/**
 * CentralVendors routes
 */
router.use('/central-vendors', centralVendorRoutes);


/**
 * HqUsers routes
 */
router.use('/hq-users', hqUserRoutes);


/**
 * StoreMasters routes
 */
router.use('/store-masters', storeMasterRoutes);


/**
 * DemoFormTestings routes
 */
router.use('/demo-form-testings', demoFormTestingRoutes);


/**
 * QaComprehensiveFieldCoverage20261105s routes
 */
router.use('/qa-comprehensive-field-coverage20261105s', qaComprehensiveFieldCoverage20261105Routes);

/**
 * Vendor_masters routes
 */
router.use('/vendor-masters', vendorMasterRoutes);


/**
 * Materials routes
 */
router.use('/materials', materialRoutes);

/**
 * Shift_masters routes
 */
router.use('/shift-masters', shiftMasterRoutes);


/**
 * Image-libraries routes
 */
router.use('/image-libraries', imageLibraryRoutes);

/**
 * Ro_ownership-types routes
 */
router.use('/ro-ownership-types', roOwnershipTypeRoutes);


/**
 * Ro_types routes
 */
router.use('/ro-types', roTypesRoutes);

/**
 * Menu-cards routes
 */
router.use('/menu-cards', menuCardMasterRoutes);


/**
 * Skus routes
 */
router.use('/skus', skuMasterRoutes);

/**
 * Cities routes
 */
router.use('/cities', cityMasterRoutes);


/**
 * Districts routes
 */
router.use('/districts', districtMasterRoutes);


/**
 * States routes
 */
router.use('/states', stateMasterRoutes);


/**
 * Login History routes
 */
router.use('/login-history', loginHistoryRoutes);


/**
 * Metrics route (Prometheus endpoint)
 * Conditionally registered based on MONITORING_ENABLED environment variable
 */
if (config.monitoring?.enabled) {
  router.use('/metrics', metricsRoutes);
}

export default router;
