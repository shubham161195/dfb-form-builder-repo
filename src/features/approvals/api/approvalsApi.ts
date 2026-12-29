import { BaseService } from '@/services/baseService'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'

/** URL segment for module approval routes, e.g. `users` → `/users/approvals/:id/approve`. */
export type ApprovalResource = 'users' | 'menus' | 'roles' | 'branches' | 'cities' | 'districts' | 'states' | string

export type ApproveApprovalInput = {
  resource: ApprovalResource
  requestId: number | string
  comment?: string
}

export type RejectApprovalInput = {
  resource: ApprovalResource
  requestId: number | string
  comment?: string
}

class ApprovalsApi extends BaseService {
  // Body must be a real object so encryption wraps it as request_data (same as cities approve).
  approve({ resource, requestId, comment }: ApproveApprovalInput) {
    return this.post<void>(API_ENDPOINTS.resourceApprovalApprove(resource, requestId), {
      comment: comment?.trim() || 'Approved',
    })
  }

  // Wire field is `reason` to match module approval reject contracts (cities/branches/etc.).
  reject({ resource, requestId, comment }: RejectApprovalInput) {
    return this.post<void>(API_ENDPOINTS.resourceApprovalReject(resource, requestId), {
      reason: comment?.trim() || undefined,
    })
  }
}

export const approvalsApi = new ApprovalsApi()
