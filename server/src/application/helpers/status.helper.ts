import {
  BranchStatus,
  UserStatus,
  OpsReportStatus,
  ShiftRosterStatus,
  LocalCampaignStatus,
  StoreStaffAccountStatus,
  StockOrderStatus,
  BosStoreStatus,
  SalesInsightStatus,
  StoreDeviceStatus,
  LoyaltySchemeStatus,
  StoreClusterStatus,
  PricePlanStatus,
  CafeRecipeStatus,
  ProductSkuStatus,
  CentralVendorStatus,
  HqUserStatus,
  StoreMasterStatus,
  DemoFormTestingStatus,
  QaComprehensiveFieldCoverage20261105Status,
  VendorMasterStatus,
  MaterialStatus,
  ShiftMasterStatus,
  ImageLibraryStatus,
  RoOwnershipTypeStatus,
  RoTypesStatus,
  RecipeStatus,
  MenuCardStatus,
  SkuStatus,
  DefaultRecipeMasterStatus,
  CityStatus,
  DistrictStatus,
  StateStatus,
} from '@application/databases/prisma/sqlite-enums';

/* HYGEN_LEGACY_STATUS_IMPORT_REMOVED

import { BranchStatus, UserStatus } from '@application/databases/prisma/sqlite-enums';
*/
// HYGEN_LEGACY_STATUS_IMPORT_CLOSED


export type EntityActiveStatus = 'active' | 'inactive';

/**
 * Type guard for shared active/inactive status strings.
 *
 * @param value
 * @returns true when value is `'active'` or `'inactive'`
 */
export function isEntityActiveStatus(value: string): value is EntityActiveStatus {
  return value === 'active' || value === 'inactive';
}

/**
 * Map active/inactive status to role boolean flag storage.
 *
 * @param status
 * @returns true when status is active
 */
export function toRoleStatusBoolean(status: EntityActiveStatus): boolean {
  return status === 'active';
}

/**
 * Map active/inactive status to menu `isActive` boolean.
 *
 * @param status
 * @returns true when status is active
 */
export function toMenuIsActive(status: EntityActiveStatus): boolean {
  return status === 'active';
}

/**
 * Map active/inactive status to Prisma `BranchStatus`.
 *
 * @param status
 * @returns branch status enum value
 */
export function toBranchStatus(status: EntityActiveStatus): BranchStatus {
  return status === 'active' ? BranchStatus.ACTIVE : BranchStatus.INACTIVE;
}

/**
 * Map active/inactive status to Prisma `UserStatus`.
 *
 * @param status
 * @returns user status enum value
 */
export function toUserStatus(status: EntityActiveStatus): UserStatus {
  return status === 'active' ? UserStatus.ACTIVE : UserStatus.INACTIVE;
}

/** Parse optional list filter for role status (active/inactive/true/false). */
export function parseRoleListStatus(status: unknown): boolean | undefined {
  if (status === undefined || status === null || status === '') {
    return undefined;
  }
  const normalized = String(status).toLowerCase();
  if (normalized === 'active' || normalized === 'true') {
    return true;
  }
  if (normalized === 'inactive' || normalized === 'false') {
    return false;
  }
  return undefined;
}

/** Parse optional list filter for menu isActive from is_active or status query params. */
export function parseMenuListIsActive(isActive: unknown, status?: unknown): boolean | undefined {
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    const normalized = String(isActive).toLowerCase();
    if (normalized === 'true' || normalized === 'active') {
      return true;
    }
    if (normalized === 'false' || normalized === 'inactive') {
      return false;
    }
  }
  if (status === undefined || status === null || status === '') {
    return undefined;
  }
  const normalized = String(status).toLowerCase();
  if (normalized === 'active') {
    return true;
  }
  if (normalized === 'inactive') {
    return false;
  }
  return undefined;
}


/**
 * Map active/inactive status to Prisma `StateStatus`.
 *
 * @param status
 * @returns state status enum value
 */
export function toStateStatus(status: EntityActiveStatus): StateStatus {
  return status === 'active' ? StateStatus.ACTIVE : StateStatus.INACTIVE;
}



/**
 * Map active/inactive status to Prisma `DistrictStatus`.
 *
 * @param status
 * @returns district status enum value
 */
export function toDistrictStatus(status: EntityActiveStatus): DistrictStatus {
  return status === 'active' ? DistrictStatus.ACTIVE : DistrictStatus.INACTIVE;
}



/**
 * Map active/inactive status to Prisma `CityStatus`.
 *
 * @param status
 * @returns city status enum value
 */
export function toCityStatus(status: EntityActiveStatus): CityStatus {
  return status === 'active' ? CityStatus.ACTIVE : CityStatus.INACTIVE;
}



export function toDefaultRecipeMasterStatus(status: EntityActiveStatus): DefaultRecipeMasterStatus {
  return status === 'active' ? DefaultRecipeMasterStatus.ACTIVE : DefaultRecipeMasterStatus.INACTIVE;
}



export function toSkuStatus(status: EntityActiveStatus): SkuStatus {
  return status === 'active' ? SkuStatus.ACTIVE : SkuStatus.INACTIVE;
}



export function toMenuCardStatus(status: EntityActiveStatus): MenuCardStatus {
  return status === 'active' ? MenuCardStatus.ACTIVE : MenuCardStatus.INACTIVE;
}



export function toRecipeStatus(status: EntityActiveStatus): RecipeStatus {
  return status === 'active' ? RecipeStatus.ACTIVE : RecipeStatus.INACTIVE;
}


/**
 * Detect deactivate/delete errors that indicate the record is already inactive.
 *
 * @param message
 * @returns true when the message describes an already-inactive entity
 */

export function toRoTypesStatus(status: EntityActiveStatus): RoTypesStatus {
  return status === 'active' ? RoTypesStatus.ACTIVE : RoTypesStatus.INACTIVE;
}



export function toRoOwnershipTypeStatus(status: EntityActiveStatus): RoOwnershipTypeStatus {
  return status === 'active' ? RoOwnershipTypeStatus.ACTIVE : RoOwnershipTypeStatus.INACTIVE;
}



export function toImageLibraryStatus(status: EntityActiveStatus): ImageLibraryStatus {
  return status === 'active' ? ImageLibraryStatus.ACTIVE : ImageLibraryStatus.INACTIVE;
}



export function toShiftMasterStatus(status: EntityActiveStatus): ShiftMasterStatus {
  return status === 'active' ? ShiftMasterStatus.ACTIVE : ShiftMasterStatus.INACTIVE;
}



export function toMaterialStatus(status: EntityActiveStatus): MaterialStatus {
  return status === 'active' ? MaterialStatus.ACTIVE : MaterialStatus.INACTIVE;
}



export function toVendorMasterStatus(status: EntityActiveStatus): VendorMasterStatus {
  return status === 'active' ? VendorMasterStatus.ACTIVE : VendorMasterStatus.INACTIVE;
}



// ***** Start Form Builder Testing *****
export function toUserManagementStatus(status: EntityActiveStatus): UserStatus {
  return status === 'active' ? UserStatus.ACTIVE : UserStatus.INACTIVE;
}
// **** End Form Builder Testing ****










export function toQaComprehensiveFieldCoverage20261105Status(status: EntityActiveStatus): QaComprehensiveFieldCoverage20261105Status {
  return status === 'active' ? QaComprehensiveFieldCoverage20261105Status.ACTIVE : QaComprehensiveFieldCoverage20261105Status.INACTIVE;
}



export function toDemoFormTestingStatus(status: EntityActiveStatus): DemoFormTestingStatus {
  return status === 'active' ? DemoFormTestingStatus.ACTIVE : DemoFormTestingStatus.INACTIVE;
}



export function toStoreMasterStatus(status: EntityActiveStatus): StoreMasterStatus {
  return status === 'active' ? StoreMasterStatus.ACTIVE : StoreMasterStatus.INACTIVE;
}



export function toHqUserStatus(status: EntityActiveStatus): HqUserStatus {
  return status === 'active' ? HqUserStatus.ACTIVE : HqUserStatus.INACTIVE;
}



export function toCentralVendorStatus(status: EntityActiveStatus): CentralVendorStatus {
  return status === 'active' ? CentralVendorStatus.ACTIVE : CentralVendorStatus.INACTIVE;
}



export function toProductSkuStatus(status: EntityActiveStatus): ProductSkuStatus {
  return status === 'active' ? ProductSkuStatus.ACTIVE : ProductSkuStatus.INACTIVE;
}



export function toCafeRecipeStatus(status: EntityActiveStatus): CafeRecipeStatus {
  return status === 'active' ? CafeRecipeStatus.ACTIVE : CafeRecipeStatus.INACTIVE;
}



export function toPricePlanStatus(status: EntityActiveStatus): PricePlanStatus {
  return status === 'active' ? PricePlanStatus.ACTIVE : PricePlanStatus.INACTIVE;
}



export function toStoreClusterStatus(status: EntityActiveStatus): StoreClusterStatus {
  return status === 'active' ? StoreClusterStatus.ACTIVE : StoreClusterStatus.INACTIVE;
}



export function toLoyaltySchemeStatus(status: EntityActiveStatus): LoyaltySchemeStatus {
  return status === 'active' ? LoyaltySchemeStatus.ACTIVE : LoyaltySchemeStatus.INACTIVE;
}



export function toStoreDeviceStatus(status: EntityActiveStatus): StoreDeviceStatus {
  return status === 'active' ? StoreDeviceStatus.ACTIVE : StoreDeviceStatus.INACTIVE;
}



export function toSalesInsightStatus(status: EntityActiveStatus): SalesInsightStatus {
  return status === 'active' ? SalesInsightStatus.ACTIVE : SalesInsightStatus.INACTIVE;
}



export function toBosStoreStatus(status: EntityActiveStatus): BosStoreStatus {
  return status === 'active' ? BosStoreStatus.ACTIVE : BosStoreStatus.INACTIVE;
}



export function toStockOrderStatus(status: EntityActiveStatus): StockOrderStatus {
  return status === 'active' ? StockOrderStatus.ACTIVE : StockOrderStatus.INACTIVE;
}



export function toStoreStaffAccountStatus(status: EntityActiveStatus): StoreStaffAccountStatus {
  return status === 'active' ? StoreStaffAccountStatus.ACTIVE : StoreStaffAccountStatus.INACTIVE;
}



export function toLocalCampaignStatus(status: EntityActiveStatus): LocalCampaignStatus {
  return status === 'active' ? LocalCampaignStatus.ACTIVE : LocalCampaignStatus.INACTIVE;
}



export function toShiftRosterStatus(status: EntityActiveStatus): ShiftRosterStatus {
  return status === 'active' ? ShiftRosterStatus.ACTIVE : ShiftRosterStatus.INACTIVE;
}



export function toOpsReportStatus(status: EntityActiveStatus): OpsReportStatus {
  return status === 'active' ? OpsReportStatus.ACTIVE : OpsReportStatus.INACTIVE;
}


export function isAlreadyInactiveError(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes('already inactive') || normalized.includes('already deleted');
}
