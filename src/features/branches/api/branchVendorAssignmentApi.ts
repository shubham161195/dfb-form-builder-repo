import { BaseService } from '@/services/baseService'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import type {
  BranchVendorAssignmentListParams,
  BranchVendorAssignmentListResult,
  BranchVendorAssignmentRequest,
  BranchVendorAssignmentSyncResult,
} from '@/features/branches/types'

// POST (bulk-create, all-or-nothing) isn't exposed here — the manage-assignments UI
// (BranchVendorAssignmentPage.tsx) syncs a branch's full desired link set via PUT for
// additions/changes and DELETE for clearing a section to zero (PUT can't represent "zero" since
// every payload row needs a real {branch_id, vendor_sku_id} pair — DELETE fills that gap, unlike
// vendor-masters' own /assign endpoint, which has no DELETE and so can't fully clear a section).
class BranchVendorAssignmentApi extends BaseService {
  // GET must always receive a real params object, never `undefined` — apiClient.ts's request
  // encryption only runs when `config.params !== undefined`.
  list(params: BranchVendorAssignmentListParams) {
    return this.get<BranchVendorAssignmentListResult>(API_ENDPOINTS.branchesAssignVendor, { params })
  }

  sync(input: BranchVendorAssignmentRequest) {
    return this.put<BranchVendorAssignmentSyncResult>(API_ENDPOINTS.branchesAssignVendor, input)
  }

  removeLinks(input: BranchVendorAssignmentRequest) {
    return this.delete<BranchVendorAssignmentSyncResult>(API_ENDPOINTS.branchesAssignVendor, { data: input })
  }
}

const branchVendorAssignmentApi = new BranchVendorAssignmentApi()

export const branchVendorAssignmentService = {
  list: (params: BranchVendorAssignmentListParams) => branchVendorAssignmentApi.list(params),
  sync: (input: BranchVendorAssignmentRequest) => branchVendorAssignmentApi.sync(input),
  removeLinks: (input: BranchVendorAssignmentRequest) => branchVendorAssignmentApi.removeLinks(input),
}
