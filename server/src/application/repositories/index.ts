/**
 * Repository Module Exports
 * Centralized singleton exports for all data access repositories.
 */

/** User account and authentication data access */
export { default as userRepository } from './user.repository';

/** Role and permission assignment data access */
export { default as roleRepository } from './role.repository';

/** Branch hierarchy and master data access */
export { default as branchMasterRepository } from './branch-master.repository';

/** Navigation menu hierarchy data access */
export { default as menuRepository } from './menu.repository';

/** Uploaded file metadata data access */
export { default as fileMetadataRepository } from './file-metadata.repository';

// HYGEN_REPOSITORY_EXPORTS

/** OpsReport data access */
export { default as opsReportRepository } from './ops-report.repository';


/** ShiftRoster data access */
export { default as shiftRosterRepository } from './shift-roster.repository';


/** LocalCampaign data access */
export { default as localCampaignRepository } from './local-campaign.repository';


/** StoreStaffAccount data access */
export { default as storeStaffAccountRepository } from './store-staff-account.repository';


/** StockOrder data access */
export { default as stockOrderRepository } from './stock-order.repository';


/** BosStore data access */
export { default as bosStoreRepository } from './bos-store.repository';


/** SalesInsight data access */
export { default as salesInsightRepository } from './sales-insight.repository';


/** StoreDevice data access */
export { default as storeDeviceRepository } from './store-device.repository';


/** LoyaltyScheme data access */
export { default as loyaltySchemeRepository } from './loyalty-scheme.repository';


/** StoreCluster data access */
export { default as storeClusterRepository } from './store-cluster.repository';


/** PricePlan data access */
export { default as pricePlanRepository } from './price-plan.repository';


/** CafeRecipe data access */
export { default as cafeRecipeRepository } from './cafe-recipe.repository';


/** ProductSku data access */
export { default as productSkuRepository } from './product-sku.repository';


/** CentralVendor data access */
export { default as centralVendorRepository } from './central-vendor.repository';


/** HqUser data access */
export { default as hqUserRepository } from './hq-user.repository';


/** StoreMaster data access */
export { default as storeMasterRepository } from './store-master.repository';


/** DemoFormTesting data access */
export { default as demoFormTestingRepository } from './demo-form-testing.repository';


/** QaComprehensiveFieldCoverage20261105 data access */
export { default as qaComprehensiveFieldCoverage20261105Repository } from './qa-comprehensive-field-coverage20261105.repository';




/** VendorMaster data access */
export { default as vendorMasterRepository } from './vendor-master.repository';


/** Material data access */
export { default as materialRepository } from './material.repository';


/** ShiftMaster data access */
export { default as shiftMasterRepository } from './shift-master.repository';


/** ImageLibrary data access */
export { default as imageLibraryRepository } from './image-library.repository';


/** RoOwnershipType data access */
export { default as roOwnershipTypeRepository } from './ro-ownership-type.repository';


/** RoTypes data access */
export { default as roTypesRepository } from './ro-types.repository';


/** Recipe data access */
export { default as recipeRepository } from './recipe.repository';


/** MenuCard data access */
export { default as menuCardRepository } from './menu-card.repository';


/** Sku data access */
export { default as skuRepository } from './sku.repository';


/** City data access */
export { default as cityRepository } from './city-master.repository';


/** District data access */
export { default as districtRepository } from './district-master.repository';


/** State data access */
export { default as stateRepository } from './state-master.repository';

/** Login history (append-only audit) data access */
export { default as loginHistoryRepository } from './login-history.repository';

/** Role-to-menu permission mapping data access */
export { default as roleMenuPermissionRepository } from './role-menu-permission.repository';

/** Approval audit log data access (Cassandra) */
export { default as approvalAuditLogRepository } from './approval-audit-log.repository';

/** Shared base repository with common CRUD helpers */
export { BaseRepository } from './base.repository';
