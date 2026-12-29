import type { SortDirection, WithRecordApproval } from '@/types'

export type VendorMasterStatus = 'active' | 'inactive'

// extends WithRecordApproval: every module's list/get endpoints return maker-checker approval
// metadata on each record now (approval/record_approval_status) — see the module generator
// README's "Approvals" section.
export interface VendorMaster extends WithRecordApproval {
  id: string
  name: string
  status: VendorMasterStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see VendorMasterFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateVendorMasterInput = Record<string, unknown>

export type UpdateVendorMasterInput = Record<string, unknown> & { id: string }

export type VendorMastersSortField = 'name' | 'status' | 'created_at'

export interface VendorMastersListParams {
  page: number
  pageSize: number
  search?: string
  status?: VendorMasterStatus
  sortBy?: VendorMastersSortField
  sortDirection?: SortDirection
  /** The backend includes each row's `approval` by default — set false to skip that join for a faster query. */
  include_approval?: boolean
}

export interface VendorMastersListResult {
  data: VendorMaster[]
  total: number
  /** New-record creation requests awaiting approval — not yet real vendorMaster records, so they're kept separate from `data` rather than mixed in with an incomplete id. */
  pendingCreates?: VendorMaster[]
}

// --- Vendor assignment (vendor <-> SKU / material linking) ---
// POST/GET/PUT /vendor-masters/assign. Modeled as its own concern rather than folded into
// VendorMaster itself: it's a many-to-many join, not a field on the vendor record, and the API
// treats it as a distinct sub-resource (its own approve/reject path, its own request/response
// shape) — see VendorAssignmentPage.tsx.

export interface VendorSkuAssignmentInput {
  vendor_id: number
  sku_id: number
}

export interface VendorMaterialAssignmentInput {
  vendor_id: number
  material_id: number
}

// At least one of sku/material must be a non-empty array (enforced by the backend, not here).
export interface VendorAssignmentRequest {
  sku?: VendorSkuAssignmentInput[]
  material?: VendorMaterialAssignmentInput[]
}

export interface VendorSkuLink {
  id: number
  vendor_id: number
  sku_id: number
  created_at?: string
  updated_at?: string
}

export interface VendorMaterialLink {
  id: number
  vendor_id: number
  material_id: number
  created_at?: string
  updated_at?: string
}

export interface VendorAssignmentListParams {
  page?: number
  limit?: number
  vendor_id?: number
  sku_id?: number
  material_id?: number
}

export interface VendorAssignmentListResult {
  sku: VendorSkuLink[]
  material: VendorMaterialLink[]
}

// PUT's response is either an applied result or a maker-checker submission summary — the exact
// field names for telling the two apart aren't pinned down by the API spec, so this is
// deliberately loose; useSyncVendorAssignmentMutation only reads `request_id`/`status` off it
// defensively to pick a toast message, never anything more.
export interface VendorAssignmentSyncResult {
  request_id?: number | string
  status?: string
  [key: string]: unknown
}

// Vendor-scoped catalogs, used by other features' pickers (e.g. branches' vendor-assignment
// screen) to build a "pick a vendor, then pick which of their SKUs/materials" flow — each
// already-linked SKU/material comes back pre-named, no separate lookup needed.
export interface VendorSkuActiveListItem {
  id: number
  name: string
}

export interface VendorSkuActiveListResult {
  vendor_id: number
  sku: VendorSkuActiveListItem[]
}

export interface VendorMaterialActiveListItem {
  id: number
  name: string
}

export interface VendorMaterialActiveListResult {
  vendor_id: number
  material: VendorMaterialActiveListItem[]
}
