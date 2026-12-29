import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRoutePermissionGuard } from '@/auth/hooks'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { MultiSelectChips } from '@/components/shared/MultiSelectChips'
import { PageHeader } from '@/components/shared/PageHeader'
import { Select } from '@/components/shared/Select'
import { ROUTES } from '@/constants/routes'
import {
  useBranchQuery,
  useBranchVendorAssignmentQuery,
  useRemoveBranchVendorAssignmentMutation,
  useSyncBranchVendorAssignmentMutation,
} from '@/features/branches/hooks'
import type { BranchVendorAssignmentRequest, BranchVendorAssignmentSyncResult } from '@/features/branches/types'
import {
  useVendorMastersActiveListQuery,
  useVendorMaterialActiveListQuery,
  useVendorSkuActiveListQuery,
} from '@/features/vendor-masters/hooks'
import { notificationService } from '@/services/notificationService'
import styles from './BranchVendorAssignmentPage.module.css'

type AssignedItem = { id: number; label: string }

function isPending(result: BranchVendorAssignmentSyncResult) {
  return Boolean(result?.approvalRequestId) || result?.status === 'PENDING'
}

export default function BranchVendorAssignmentPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const canEdit = useRoutePermissionGuard(ROUTES.branches, 'edit')

  const branchQuery = useBranchQuery(id)
  const assignmentQuery = useBranchVendorAssignmentQuery(id)
  const vendorsQuery = useVendorMastersActiveListQuery({ page: 1, pageSize: 200 })
  const syncMutation = useSyncBranchVendorAssignmentMutation()
  const removeMutation = useRemoveBranchVendorAssignmentMutation()

  // `null` = "no local edits yet, mirror the server." Existing links only carry an id (the GET
  // response has no SKU/material name attached) — they display as a raw id unless the user
  // re-adds the same vendor in the picker below, which resolves the real name.
  const [skuItemsState, setSkuItemsState] = useState<AssignedItem[] | null>(null)
  const [materialItemsState, setMaterialItemsState] = useState<AssignedItem[] | null>(null)

  const currentSkuItems = useMemo<AssignedItem[]>(
    () => (assignmentQuery.data?.vendor_sku ?? []).map((link) => ({ id: link.vendor_sku_id, label: `Vendor SKU #${link.vendor_sku_id}` })),
    [assignmentQuery.data],
  )
  const currentMaterialItems = useMemo<AssignedItem[]>(
    () =>
      (assignmentQuery.data?.vendor_material ?? []).map((link) => ({
        id: link.vendor_material_id,
        label: `Vendor material #${link.vendor_material_id}`,
      })),
    [assignmentQuery.data],
  )

  const skuItems = skuItemsState ?? currentSkuItems
  const materialItems = materialItemsState ?? currentMaterialItems

  // "Add from vendor" panel: pick a vendor, browse what they supply, add some of it.
  const [pickerVendorId, setPickerVendorId] = useState('')
  const [pendingSkuIds, setPendingSkuIds] = useState<string[]>([])
  const [pendingMaterialIds, setPendingMaterialIds] = useState<string[]>([])

  const numericPickerVendorId = pickerVendorId ? Number(pickerVendorId) : undefined
  const vendorSkusQuery = useVendorSkuActiveListQuery(numericPickerVendorId)
  const vendorMaterialsQuery = useVendorMaterialActiveListQuery(numericPickerVendorId)

  const vendorOptions = useMemo(
    () => (vendorsQuery.data?.data ?? []).map((vendor) => ({ label: vendor.name, value: String(vendor.id) })),
    [vendorsQuery.data],
  )
  const pickerVendorName = vendorOptions.find((option) => option.value === pickerVendorId)?.label ?? ''

  const existingSkuIds = useMemo(() => new Set(skuItems.map((item) => item.id)), [skuItems])
  const existingMaterialIds = useMemo(() => new Set(materialItems.map((item) => item.id)), [materialItems])

  const skuPickerOptions = useMemo(
    () =>
      (vendorSkusQuery.data?.sku ?? [])
        .filter((item) => !existingSkuIds.has(item.id))
        .map((item) => ({ label: item.name, value: String(item.id) })),
    [vendorSkusQuery.data, existingSkuIds],
  )
  const materialPickerOptions = useMemo(
    () =>
      (vendorMaterialsQuery.data?.material ?? [])
        .filter((item) => !existingMaterialIds.has(item.id))
        .map((item) => ({ label: item.name, value: String(item.id) })),
    [vendorMaterialsQuery.data, existingMaterialIds],
  )

  function handleVendorChange(vendorId: string) {
    setPickerVendorId(vendorId)
    setPendingSkuIds([])
    setPendingMaterialIds([])
  }

  function handleAddToBranch() {
    if (pendingSkuIds.length > 0) {
      const bySkuId = new Map((vendorSkusQuery.data?.sku ?? []).map((item) => [String(item.id), item.name]))
      const added = pendingSkuIds.map((skuId) => ({ id: Number(skuId), label: `${pickerVendorName} — ${bySkuId.get(skuId) ?? skuId}` }))
      setSkuItemsState([...skuItems, ...added])
    }
    if (pendingMaterialIds.length > 0) {
      const byMaterialId = new Map((vendorMaterialsQuery.data?.material ?? []).map((item) => [String(item.id), item.name]))
      const added = pendingMaterialIds.map((materialId) => ({
        id: Number(materialId),
        label: `${pickerVendorName} — ${byMaterialId.get(materialId) ?? materialId}`,
      }))
      setMaterialItemsState([...materialItems, ...added])
    }
    setPendingSkuIds([])
    setPendingMaterialIds([])
  }

  function removeSkuItem(itemId: number) {
    setSkuItemsState(skuItems.filter((item) => item.id !== itemId))
  }

  function removeMaterialItem(itemId: number) {
    setMaterialItemsState(materialItems.filter((item) => item.id !== itemId))
  }

  const isLoading = branchQuery.isLoading || assignmentQuery.isLoading
  const isError = branchQuery.isError || !branchQuery.data

  if (isLoading) {
    return <Loader fullHeight label="Loading branch vendor assignments..." />
  }

  if (isError) {
    return (
      <ErrorState title="Branch not found" description="This branch may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.branches)}>Back to branches</Button>
      </ErrorState>
    )
  }

  const branch = branchQuery.data
  const branchId = Number(branch.id)
  const skuChanged = skuItemsState !== null
  const materialChanged = materialItemsState !== null
  const isDirty = skuChanged || materialChanged
  const isSaving = syncMutation.isPending || removeMutation.isPending

  async function handleSave() {
    const putPayload: BranchVendorAssignmentRequest = {}
    const deletePayload: BranchVendorAssignmentRequest = {}

    if (skuChanged) {
      if (skuItems.length > 0) {
        putPayload.vendor_sku = skuItems.map((item) => ({ branch_id: branchId, vendor_sku_id: item.id }))
      } else if (currentSkuItems.length > 0) {
        deletePayload.vendor_sku = currentSkuItems.map((item) => ({ branch_id: branchId, vendor_sku_id: item.id }))
      }
    }

    if (materialChanged) {
      if (materialItems.length > 0) {
        putPayload.vendor_material = materialItems.map((item) => ({ branch_id: branchId, vendor_material_id: item.id }))
      } else if (currentMaterialItems.length > 0) {
        deletePayload.vendor_material = currentMaterialItems.map((item) => ({ branch_id: branchId, vendor_material_id: item.id }))
      }
    }

    const results: BranchVendorAssignmentSyncResult[] = []
    if (Object.keys(putPayload).length > 0) {
      results.push(await syncMutation.mutateAsync(putPayload))
    }
    if (Object.keys(deletePayload).length > 0) {
      results.push(await removeMutation.mutateAsync(deletePayload))
    }

    notificationService.success(
      results.some(isPending) ? 'Assignment change submitted for approval' : 'Branch vendor assignments updated',
    )
    setSkuItemsState(null)
    setMaterialItemsState(null)
  }

  return (
    <div>
      <PageHeader
        title={`Manage vendor assignments — ${branch.branch_name}`}
        description="Assign which vendor-supplied SKUs and materials this branch receives."
        actions={
          <Button variant="secondary" onClick={() => navigate(ROUTES.branchDetail(branch.id))}>
            Back
          </Button>
        }
      />

      <Card>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="branch-assign-vendor">
            Vendor
          </label>
          <Select id="branch-assign-vendor" value={pickerVendorId} onChange={(event) => handleVendorChange(event.target.value)}>
            <option value="">Choose a vendor...</option>
            {vendorOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {pickerVendorId ? (
          <>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="branch-assign-vendor-skus">
                {pickerVendorName}&apos;s SKUs
              </label>
              <MultiSelectChips
                id="branch-assign-vendor-skus"
                options={skuPickerOptions}
                value={pendingSkuIds}
                disabled={vendorSkusQuery.isLoading}
                placeholder={vendorSkusQuery.isLoading ? 'Loading SKUs...' : 'Select SKUs to add...'}
                onChange={(event) => setPendingSkuIds(Array.from(event.target.selectedOptions).map((option) => option.value))}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="branch-assign-vendor-materials">
                {pickerVendorName}&apos;s materials
              </label>
              <MultiSelectChips
                id="branch-assign-vendor-materials"
                options={materialPickerOptions}
                value={pendingMaterialIds}
                disabled={vendorMaterialsQuery.isLoading}
                placeholder={vendorMaterialsQuery.isLoading ? 'Loading materials...' : 'Select materials to add...'}
                onChange={(event) => setPendingMaterialIds(Array.from(event.target.selectedOptions).map((option) => option.value))}
              />
            </div>

            <div className={styles.addRow}>
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddToBranch}
                disabled={pendingSkuIds.length === 0 && pendingMaterialIds.length === 0}
              >
                Add to branch
              </Button>
            </div>
          </>
        ) : null}
      </Card>

      <Card className={styles.listsCard}>
        <div className={styles.listSection}>
          <h3 className={styles.sectionTitle}>Assigned SKUs</h3>
          {skuItems.length === 0 ? (
            <p className={styles.emptyNote}>No SKUs assigned yet.</p>
          ) : (
            <ul className={styles.linkList}>
              {skuItems.map((item) => (
                <li key={item.id} className={styles.linkRow}>
                  <span>{item.label}</span>
                  <button type="button" className={styles.removeButton} onClick={() => removeSkuItem(item.id)} aria-label={`Remove ${item.label}`}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.listSection}>
          <h3 className={styles.sectionTitle}>Assigned materials</h3>
          {materialItems.length === 0 ? (
            <p className={styles.emptyNote}>No materials assigned yet.</p>
          ) : (
            <ul className={styles.linkList}>
              {materialItems.map((item) => (
                <li key={item.id} className={styles.linkRow}>
                  <span>{item.label}</span>
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => removeMaterialItem(item.id)}
                    aria-label={`Remove ${item.label}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => navigate(ROUTES.branchDetail(branch.id))} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!canEdit || !isDirty} loading={isSaving}>
            Save assignments
          </Button>
        </div>
      </Card>
    </div>
  )
}
