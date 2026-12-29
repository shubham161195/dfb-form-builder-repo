import { BaseService } from '@/services/baseService'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import type {
  VendorAssignmentListParams,
  VendorAssignmentListResult,
  VendorAssignmentRequest,
  VendorAssignmentSyncResult,
  VendorMaterialActiveListResult,
  VendorSkuActiveListResult,
} from '@/features/vendor-masters/types'

// POST /vendor-masters/assign (bulk-create, all-or-nothing) isn't exposed here — the manage-
// assignments UI (VendorAssignmentPage.tsx) only ever syncs one vendor's full desired link set
// via PUT, which is idempotent and needs no create/update branching. Add create() if a future
// bulk multi-vendor import flow needs the strict all-or-nothing POST semantics instead.
class VendorAssignmentApi extends BaseService {
  // GET must always receive a real params object, never `undefined` — apiClient.ts's request
  // encryption only runs when `config.params !== undefined` (see dynamicFieldOptionsService.ts
  // for the bug this caused when that rule was missed for an unfiltered list call).
  list(params: VendorAssignmentListParams) {
    return this.get<VendorAssignmentListResult>(API_ENDPOINTS.vendorMastersAssign, { params })
  }

  sync(input: VendorAssignmentRequest) {
    return this.put<VendorAssignmentSyncResult>(API_ENDPOINTS.vendorMastersAssign, input)
  }

  // Scoped to one vendor's currently-active links — used by other features (e.g. branches'
  // vendor-assignment picker) to browse what a specific vendor supplies, pre-named.
  vendorSkuActiveList(vendorId: number) {
    return this.get<VendorSkuActiveListResult>(API_ENDPOINTS.vendorMastersAssignSkuActiveList, {
      params: { vendor_id: vendorId },
    })
  }

  vendorMaterialActiveList(vendorId: number) {
    return this.get<VendorMaterialActiveListResult>(API_ENDPOINTS.vendorMastersAssignMaterialActiveList, {
      params: { vendor_id: vendorId },
    })
  }
}

export const vendorAssignmentApi = new VendorAssignmentApi()

export const vendorAssignmentService = {
  list: (params: VendorAssignmentListParams) => vendorAssignmentApi.list(params),
  sync: (input: VendorAssignmentRequest) => vendorAssignmentApi.sync(input),
  vendorSkuActiveList: (vendorId: number) => vendorAssignmentApi.vendorSkuActiveList(vendorId),
  vendorMaterialActiveList: (vendorId: number) => vendorAssignmentApi.vendorMaterialActiveList(vendorId),
}
