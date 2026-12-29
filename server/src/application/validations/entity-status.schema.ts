import { z } from 'zod';

const entityIdParamSchema = z.object({
  id: z
    .string({
      error: 'Entity ID is required',
    })
    .transform((val) => parseInt(val, 10))
    .refine((val) => !isNaN(val) && val > 0, {
      message: 'Entity ID must be a valid positive number',
    }),
});

const entityStatusBodySchema = z.object({
  status: z.enum(['active', 'inactive'], {
    error: 'Status must be active or inactive',
  }),
});

export const updateRoleStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});

export const updateMenuStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});

export const updateBranchStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});





export const updateStateStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateDistrictStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateCityStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateDefaultRecipeMasterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateSkuStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateMenuCardStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateRecipeStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});




export const updateRoTypesStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateRoOwnershipTypeStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateImageLibraryStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateShiftMasterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateMaterialStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateVendorMasterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});












export const updateQaComprehensiveFieldCoverage20261105StatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateDemoFormTestingStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateStoreMasterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateHqUserStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateCentralVendorStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateProductSkuStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateCafeRecipeStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updatePricePlanStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateStoreClusterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateLoyaltySchemeStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateStoreDeviceStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateSalesInsightStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateBosStoreStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateStockOrderStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateStoreStaffAccountStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateLocalCampaignStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateShiftRosterStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});



export const updateOpsReportStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});

export const updateUserStatusSchema = z.object({
  params: entityIdParamSchema,
  body: entityStatusBodySchema,
});
