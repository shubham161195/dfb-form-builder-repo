import type { SortDirection, WithRecordApproval } from '@/types'

export type BranchStatus = 'active' | 'inactive'

export interface Branch extends WithRecordApproval {
  id: string
  parent_id: string | number | null
  branch_name: string
  branch_code: string
  state_id: string | number
  district_id: string | number
  city_id: string | number
  address: string | null
  contact_no: string | null
  pin?: string | null
  lat?: number | string | null
  long?: number | string | null
  ro_type_id?: string | number | null
  ro_ownership_type_id?: string | number | null
  menu_card_id?: string | number | null
  account_name?: string | null
  account_number?: string | null
  ifsc?: string | null
  upi_id?: string | null
  status: BranchStatus
  created_at?: string
  updated_at?: string
}

// Add/Edit uses the dynamic form engine (formId "branch-form") — its fields are fetched from
// the API at runtime, not known here, so these stay loose rather than mirroring `Branch`.
export type CreateBranchInput = Record<string, unknown>
export type UpdateBranchInput = Record<string, unknown> & { id: string }

export type BranchesSortField = 'branch_name' | 'branch_code' | 'address' | 'status' | 'created_at'

export interface BranchesListParams {
  page: number
  pageSize: number
  search?: string
  status?: BranchStatus
  sortBy?: BranchesSortField
  sortDirection?: SortDirection
}

export interface BranchesListResult {
  data: Branch[]
  total: number
}

// Node shape for the /branches/tree endpoint. `id` is numeric so it can be sent back
// directly in a user's branch_ids payload.
export interface BranchTreeItem {
  id: number
  name: string
  children?: BranchTreeItem[]
}

export interface BranchesTreeListParams {
  active_only: boolean
}

// --- Branch vendor assignment (branch <-> vendor_sku / vendor_material linking) ---
// GET/POST/PUT/DELETE /branches/assign-vendor. `vendor_sku_id`/`vendor_material_id` are the
// `id` of a vendor<->SKU / vendor<->material LINK from the vendor-masters assign feature (see
// src/features/vendor-masters/types), not a raw SKU/material id — a branch is assigned to a
// specific "this vendor supplies this SKU" pairing, not to the SKU itself.

export interface BranchVendorSkuAssignmentInput {
  branch_id: number
  vendor_sku_id: number
}

export interface BranchVendorMaterialAssignmentInput {
  branch_id: number
  vendor_material_id: number
}

// At least one of vendor_sku/vendor_material must be a non-empty array (enforced by the
// backend, not here) — this same shape is reused for POST (create), PUT (sync/replace), and
// DELETE (remove specific links), per the API spec.
export interface BranchVendorAssignmentRequest {
  vendor_sku?: BranchVendorSkuAssignmentInput[]
  vendor_material?: BranchVendorMaterialAssignmentInput[]
}

export interface BranchVendorSkuLink {
  id: number
  branch_id: number
  vendor_sku_id: number
  created_at?: string
  updated_at?: string
}

export interface BranchVendorMaterialLink {
  id: number
  branch_id: number
  vendor_material_id: number
  created_at?: string
  updated_at?: string
}

export interface BranchVendorAssignmentListParams {
  page?: number
  limit?: number
  branch_id?: number
  vendor_sku_id?: number
  vendor_material_id?: number
}

export interface BranchVendorAssignmentListResult {
  vendor_sku: BranchVendorSkuLink[]
  vendor_material: BranchVendorMaterialLink[]
}

// PUT/DELETE's response is either an applied result or a maker-checker submission summary. The
// pending-approval shape is documented as { approvalRequestId, requestNo, status, entityType };
// applied responses aren't pinned down as precisely, so this stays loose and
// useSyncBranchVendorAssignmentMutation/useRemoveBranchVendorAssignmentMutation only read
// `approvalRequestId`/`status` defensively to pick a toast message.
export interface BranchVendorAssignmentSyncResult {
  approvalRequestId?: number | string
  requestNo?: string
  status?: string
  entityType?: string
  links_deleted?: number
  [key: string]: unknown
}
