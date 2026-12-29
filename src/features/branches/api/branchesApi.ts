import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  CreateBranchInput,
  UpdateBranchInput,
  Branch,
  BranchesListParams,
  BranchesListResult,
  BranchTreeItem,
  BranchesTreeListParams,
} from '@/features/branches/types'

// The backend tree can arrive with `branch_name` or a bare `name`, and ids as numbers or
// strings — normalize both so the UI always deals with { id: number, name, children }.
interface BackendBranchTreeNode {
  id: number | string
  branch_name?: string
  name?: string
  children?: BackendBranchTreeNode[]
}

function toBranchTreeItem(node: BackendBranchTreeNode): BranchTreeItem {
  return {
    id: Number(node.id),
    name: node.branch_name ?? node.name ?? String(node.id),
    children: node.children?.map(toBranchTreeItem) ?? [],
  }
}

class BranchesApi extends BaseService {
  list(params: BranchesListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    return this.get<BranchesListResult>(API_ENDPOINTS.branches, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
  }

  async treeList(params: BranchesTreeListParams) {
    const raw = await this.get<BackendBranchTreeNode[]>(API_ENDPOINTS.branchesTree, { params })
    return raw.map(toBranchTreeItem)
  }

  getById(id: string) {
    return this.get<Branch>(API_ENDPOINTS.branch(id))
  }

  create(input: CreateBranchInput) {
    return this.post<Branch>(API_ENDPOINTS.branches, input)
  }

  update(input: UpdateBranchInput) {
    const { id, ...rest } = input
    return this.put<Branch>(API_ENDPOINTS.branch(id), rest)
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.branch(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way an exportExcel() would.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.branchesImport, {
      params: { format },
      responseType: 'blob',
    })
    return response.data
  }

  // multipart/form-data upload — apiClient.ts's encryptRequestConfig skips encryption for
  // FormData bodies automatically, but the response is the normal encrypted envelope like every
  // other endpoint, so this goes through BaseService as usual. Valid rows are imported even if
  // others in the same file fail, so a non-2xx response here means the whole request was
  // rejected (bad file, too large, no permission, ...), not a per-row failure — those come back
  // inside the ImportSummary payload.
  importFile(file: File) {
    const body = new FormData()
    body.append('file', file)
    return this.post<ImportSummary>(API_ENDPOINTS.branchesImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // The body must always be a real object, not omitted — BaseService only encrypts into
  // request_data when a body is actually passed (see apiClient.ts's encryptRequestConfig), and
  // the backend expects request_data on this endpoint regardless. `comment` defaults to a fixed
  // string rather than being left empty for the same reason.
  approve(requestId: number | string, comment?: string) {
    return this.post<void>(API_ENDPOINTS.branchesApprovalApprove(requestId), {
      comment: comment?.trim() || 'Approved',
    })
  }

  // Wire field is `reason`, not `comment` — matches this endpoint's documented request body,
  // distinct from approve()'s `comment` above.
  reject(requestId: number | string, comment?: string) {
    return this.post<void>(API_ENDPOINTS.branchesApprovalReject(requestId), {
      reason: comment?.trim() || undefined,
    })
  }
}

export const branchesApi = new BranchesApi()
