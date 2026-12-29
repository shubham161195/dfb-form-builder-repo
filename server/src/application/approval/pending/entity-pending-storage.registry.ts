import type { EntityPendingStorageHandler } from './entity-pending-storage.types';
import menuPendingStorageHandler from './menu-pending-storage.handler';
import userPendingStorageHandler from './user-pending-storage.handler';
import branchPendingStorageHandler from './branch-pending-storage.handler';
import rolePendingStorageHandler from './role-pending-storage.handler';
import { ApprovalError } from '@application/approval/approval.errors';
// HYGEN_PENDING_STORAGE_IMPORTS

import opsReportPendingStorageHandler from './ops-report-pending-storage.handler';


import shiftRosterPendingStorageHandler from './shift-roster-pending-storage.handler';


import localCampaignPendingStorageHandler from './local-campaign-pending-storage.handler';


import storeStaffAccountPendingStorageHandler from './store-staff-account-pending-storage.handler';


import stockOrderPendingStorageHandler from './stock-order-pending-storage.handler';


import bosStorePendingStorageHandler from './bos-store-pending-storage.handler';


import salesInsightPendingStorageHandler from './sales-insight-pending-storage.handler';


import storeDevicePendingStorageHandler from './store-device-pending-storage.handler';


import loyaltySchemePendingStorageHandler from './loyalty-scheme-pending-storage.handler';


import storeClusterPendingStorageHandler from './store-cluster-pending-storage.handler';


import pricePlanPendingStorageHandler from './price-plan-pending-storage.handler';


import cafeRecipePendingStorageHandler from './cafe-recipe-pending-storage.handler';


import productSkuPendingStorageHandler from './product-sku-pending-storage.handler';


import centralVendorPendingStorageHandler from './central-vendor-pending-storage.handler';


import hqUserPendingStorageHandler from './hq-user-pending-storage.handler';


import storeMasterPendingStorageHandler from './store-master-pending-storage.handler';


import demoFormTestingPendingStorageHandler from './demo-form-testing-pending-storage.handler';


import qaComprehensiveFieldCoverage20261105PendingStorageHandler from './qa-comprehensive-field-coverage20261105-pending-storage.handler';

















import vendorMasterPendingStorageHandler from './vendor-master-pending-storage.handler';


import materialPendingStorageHandler from './material-pending-storage.handler';


import shiftMasterPendingStorageHandler from './shift-master-pending-storage.handler';


import imageLibraryPendingStorageHandler from './image-library-pending-storage.handler';




import roOwnershipTypePendingStorageHandler from './ro-ownership-type-pending-storage.handler';


import roTypesPendingStorageHandler from './ro-types-pending-storage.handler';




import menuCardPendingStorageHandler from './menu-card-pending-storage.handler';


import skuPendingStorageHandler from './sku-pending-storage.handler';




import cityPendingStorageHandler from './city-pending-storage.handler';


import districtPendingStorageHandler from './district-pending-storage.handler';


import statePendingStorageHandler from './state-pending-storage.handler';


class EntityPendingStorageRegistry {
  private readonly handlers = new Map<string, EntityPendingStorageHandler>();

  constructor() {
    this.register(menuPendingStorageHandler);
    this.register(userPendingStorageHandler);
    this.register(branchPendingStorageHandler);
    this.register(rolePendingStorageHandler);
    // HYGEN_PENDING_STORAGE_REGISTER

    this.register(opsReportPendingStorageHandler); // hygen-register:opsReportPendingStorageHandler


    this.register(shiftRosterPendingStorageHandler); // hygen-register:shiftRosterPendingStorageHandler


    this.register(localCampaignPendingStorageHandler); // hygen-register:localCampaignPendingStorageHandler


    this.register(storeStaffAccountPendingStorageHandler); // hygen-register:storeStaffAccountPendingStorageHandler


    this.register(stockOrderPendingStorageHandler); // hygen-register:stockOrderPendingStorageHandler


    this.register(bosStorePendingStorageHandler); // hygen-register:bosStorePendingStorageHandler


    this.register(salesInsightPendingStorageHandler); // hygen-register:salesInsightPendingStorageHandler


    this.register(storeDevicePendingStorageHandler); // hygen-register:storeDevicePendingStorageHandler


    this.register(loyaltySchemePendingStorageHandler); // hygen-register:loyaltySchemePendingStorageHandler


    this.register(storeClusterPendingStorageHandler); // hygen-register:storeClusterPendingStorageHandler


    this.register(pricePlanPendingStorageHandler); // hygen-register:pricePlanPendingStorageHandler


    this.register(cafeRecipePendingStorageHandler); // hygen-register:cafeRecipePendingStorageHandler


    this.register(productSkuPendingStorageHandler); // hygen-register:productSkuPendingStorageHandler


    this.register(centralVendorPendingStorageHandler); // hygen-register:centralVendorPendingStorageHandler


    this.register(hqUserPendingStorageHandler); // hygen-register:hqUserPendingStorageHandler


    this.register(storeMasterPendingStorageHandler); // hygen-register:storeMasterPendingStorageHandler


    this.register(demoFormTestingPendingStorageHandler); // hygen-register:demoFormTestingPendingStorageHandler


    this.register(qaComprehensiveFieldCoverage20261105PendingStorageHandler); // hygen-register:qaComprehensiveFieldCoverage20261105PendingStorageHandler

















    this.register(vendorMasterPendingStorageHandler); // hygen-register:vendorMasterPendingStorageHandler


    this.register(materialPendingStorageHandler); // hygen-register:materialPendingStorageHandler


    this.register(shiftMasterPendingStorageHandler); // hygen-register:shiftMasterPendingStorageHandler


    this.register(imageLibraryPendingStorageHandler); // hygen-register:imageLibraryPendingStorageHandler




    this.register(roOwnershipTypePendingStorageHandler); // hygen-register:roOwnershipTypePendingStorageHandler


    this.register(roTypesPendingStorageHandler); // hygen-register:roTypesPendingStorageHandler




    this.register(menuCardPendingStorageHandler); // hygen-register:menuCardPendingStorageHandler


    this.register(skuPendingStorageHandler); // hygen-register:skuPendingStorageHandler




    this.register(cityPendingStorageHandler); // hygen-register:cityPendingStorageHandler


    this.register(districtPendingStorageHandler); // hygen-register:districtPendingStorageHandler


    this.register(statePendingStorageHandler); // hygen-register:statePendingStorageHandler

  }

  register(handler: EntityPendingStorageHandler): void {
    this.handlers.set(handler.entityType, handler);
  }

  getOptional(entityType: string): EntityPendingStorageHandler | undefined {
    return this.handlers.get(entityType);
  }

  get(entityType: string): EntityPendingStorageHandler {
    const handler = this.handlers.get(entityType);
    if (!handler) {
      throw new ApprovalError(
        `No entity pending storage handler registered for entity type ${entityType}`,
        500
      );
    }
    return handler;
  }
}

export default new EntityPendingStorageRegistry();
