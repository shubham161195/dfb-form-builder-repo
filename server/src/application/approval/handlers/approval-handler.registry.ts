import type { ApprovalApplyHandler } from '@application/approval/apply-handler.port';
import { ApprovalError } from '@application/approval/approval.errors';
import userApprovalApplyHandler from './user-approval-apply.handler';
import branchApprovalApplyHandler from './branch-approval-apply.handler';
import menuApprovalApplyHandler from './menu-approval-apply.handler';
import roleApprovalApplyHandler from './role-approval-apply.handler';

import opsReportApprovalApplyHandler from './ops-report-approval-apply.handler';


import shiftRosterApprovalApplyHandler from './shift-roster-approval-apply.handler';


import localCampaignApprovalApplyHandler from './local-campaign-approval-apply.handler';


import storeStaffAccountApprovalApplyHandler from './store-staff-account-approval-apply.handler';


import stockOrderApprovalApplyHandler from './stock-order-approval-apply.handler';


import bosStoreApprovalApplyHandler from './bos-store-approval-apply.handler';


import salesInsightApprovalApplyHandler from './sales-insight-approval-apply.handler';


import storeDeviceApprovalApplyHandler from './store-device-approval-apply.handler';


import loyaltySchemeApprovalApplyHandler from './loyalty-scheme-approval-apply.handler';


import storeClusterApprovalApplyHandler from './store-cluster-approval-apply.handler';


import pricePlanApprovalApplyHandler from './price-plan-approval-apply.handler';


import cafeRecipeApprovalApplyHandler from './cafe-recipe-approval-apply.handler';


import productSkuApprovalApplyHandler from './product-sku-approval-apply.handler';


import centralVendorApprovalApplyHandler from './central-vendor-approval-apply.handler';


import hqUserApprovalApplyHandler from './hq-user-approval-apply.handler';


import storeMasterApprovalApplyHandler from './store-master-approval-apply.handler';


import demoFormTestingApprovalApplyHandler from './demo-form-testing-approval-apply.handler';


import qaComprehensiveFieldCoverage20261105ApprovalApplyHandler from './qa-comprehensive-field-coverage20261105-approval-apply.handler';

















import vendorMasterApprovalApplyHandler from './vendor-master-approval-apply.handler';
import vendorAssignmentApprovalApplyHandler from './vendor-assignment-approval-apply.handler';
import branchVendorAssignmentApprovalApplyHandler from './branch-vendor-assignment-approval-apply.handler';


import materialApprovalApplyHandler from './material-approval-apply.handler';


import shiftMasterApprovalApplyHandler from './shift-master-approval-apply.handler';


import imageLibraryApprovalApplyHandler from './image-library-approval-apply.handler';




import roOwnershipTypeApprovalApplyHandler from './ro-ownership-type-approval-apply.handler';


import roTypesApprovalApplyHandler from './ro-types-approval-apply.handler';




import menuCardApprovalApplyHandler from './menu-card-approval-apply.handler';


import skuApprovalApplyHandler from './sku-approval-apply.handler';




import cityApprovalApplyHandler from './city-approval-apply.handler';


import districtApprovalApplyHandler from './district-approval-apply.handler';


import stateApprovalApplyHandler from './state-approval-apply.handler';


class ApprovalHandlerRegistry {
  private readonly handlers = new Map<string, ApprovalApplyHandler>();

  constructor() {
    this.register(userApprovalApplyHandler);
    this.register(branchApprovalApplyHandler);
    this.register(menuApprovalApplyHandler);
    this.register(roleApprovalApplyHandler);

    this.register(opsReportApprovalApplyHandler); // hygen-register:opsReportApprovalApplyHandler


    this.register(shiftRosterApprovalApplyHandler); // hygen-register:shiftRosterApprovalApplyHandler


    this.register(localCampaignApprovalApplyHandler); // hygen-register:localCampaignApprovalApplyHandler


    this.register(storeStaffAccountApprovalApplyHandler); // hygen-register:storeStaffAccountApprovalApplyHandler


    this.register(stockOrderApprovalApplyHandler); // hygen-register:stockOrderApprovalApplyHandler


    this.register(bosStoreApprovalApplyHandler); // hygen-register:bosStoreApprovalApplyHandler


    this.register(salesInsightApprovalApplyHandler); // hygen-register:salesInsightApprovalApplyHandler


    this.register(storeDeviceApprovalApplyHandler); // hygen-register:storeDeviceApprovalApplyHandler


    this.register(loyaltySchemeApprovalApplyHandler); // hygen-register:loyaltySchemeApprovalApplyHandler


    this.register(storeClusterApprovalApplyHandler); // hygen-register:storeClusterApprovalApplyHandler


    this.register(pricePlanApprovalApplyHandler); // hygen-register:pricePlanApprovalApplyHandler


    this.register(cafeRecipeApprovalApplyHandler); // hygen-register:cafeRecipeApprovalApplyHandler


    this.register(productSkuApprovalApplyHandler); // hygen-register:productSkuApprovalApplyHandler


    this.register(centralVendorApprovalApplyHandler); // hygen-register:centralVendorApprovalApplyHandler


    this.register(hqUserApprovalApplyHandler); // hygen-register:hqUserApprovalApplyHandler


    this.register(storeMasterApprovalApplyHandler); // hygen-register:storeMasterApprovalApplyHandler


    this.register(demoFormTestingApprovalApplyHandler); // hygen-register:demoFormTestingApprovalApplyHandler


    this.register(qaComprehensiveFieldCoverage20261105ApprovalApplyHandler); // hygen-register:qaComprehensiveFieldCoverage20261105ApprovalApplyHandler

















    this.register(vendorMasterApprovalApplyHandler); // hygen-register:vendorMasterApprovalApplyHandler
    this.register(vendorAssignmentApprovalApplyHandler);
    this.register(branchVendorAssignmentApprovalApplyHandler);


    this.register(materialApprovalApplyHandler); // hygen-register:materialApprovalApplyHandler


    this.register(shiftMasterApprovalApplyHandler); // hygen-register:shiftMasterApprovalApplyHandler


    this.register(imageLibraryApprovalApplyHandler); // hygen-register:imageLibraryApprovalApplyHandler




    this.register(roOwnershipTypeApprovalApplyHandler); // hygen-register:roOwnershipTypeApprovalApplyHandler


    this.register(roTypesApprovalApplyHandler); // hygen-register:roTypesApprovalApplyHandler




    this.register(menuCardApprovalApplyHandler); // hygen-register:menuCardApprovalApplyHandler


    this.register(skuApprovalApplyHandler); // hygen-register:skuApprovalApplyHandler




    this.register(cityApprovalApplyHandler); // hygen-register:cityApprovalApplyHandler


    this.register(districtApprovalApplyHandler); // hygen-register:districtApprovalApplyHandler


    this.register(stateApprovalApplyHandler); // hygen-register:stateApprovalApplyHandler

  }

  register(handler: ApprovalApplyHandler): void {
    this.handlers.set(handler.entityType, handler);
  }

  get(entityType: string): ApprovalApplyHandler {
    const handler = this.handlers.get(entityType);
    if (!handler) {
      throw new ApprovalError(`No approval apply handler registered for entity type ${entityType}`, 500);
    }
    return handler;
  }
}

export default new ApprovalHandlerRegistry();
