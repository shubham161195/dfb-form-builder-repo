import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRoutePermissionGuard } from '@/auth/hooks'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { PageHeader } from '@/components/shared/PageHeader'
import { ROUTES } from '@/constants/routes'
import { BranchFormModal } from '@/features/branches/components/BranchFormModal'
import { BranchStatusBadge } from '@/features/branches/components/BranchStatusBadge'
import { useDeleteBranchMutation, useBranchQuery } from '@/features/branches/hooks'
import styles from './BranchViewPage.module.css'

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—'
  return String(value)
}

export default function BranchViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const branchQuery = useBranchQuery(id)
  const deleteMutation = useDeleteBranchMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.branches, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.branches, 'delete')
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (branchQuery.isLoading) {
    return <Loader fullHeight label="Loading branch..." />
  }

  if (branchQuery.isError || !branchQuery.data) {
    return (
      <ErrorState title="Branch not found" description="This branch may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.branches)}>Back to branches</Button>
      </ErrorState>
    )
  }

  const branch = branchQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(branch.id)
    navigate(ROUTES.branches, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={branch.branch_name}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.branchVendorAssign(branch.id))}>
                Manage vendor assignments
              </Button>
            ) : null}
            {canUpdate ? (
              <Button variant="secondary" onClick={() => setIsEditOpen(true)}>
                Edit
              </Button>
            ) : null}
            {canDelete ? (
              <Button variant="danger" onClick={() => setIsDeleteOpen(true)}>
                Delete
              </Button>
            ) : null}
          </>
        }
      />

      <Card>
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Branch name</dt>
            <dd className={styles.value}>{displayValue(branch.branch_name)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Branch code</dt>
            <dd className={styles.value}>{displayValue(branch.branch_code)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Parent branch</dt>
            <dd className={styles.value}>{displayValue(branch.parent_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <BranchStatusBadge status={branch.status} />
            </dd>
          </div>

          <div className={styles.field}>
            <dt className={styles.label}>State</dt>
            <dd className={styles.value}>{displayValue(branch.state_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>District</dt>
            <dd className={styles.value}>{displayValue(branch.district_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>City</dt>
            <dd className={styles.value}>{displayValue(branch.city_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>PIN</dt>
            <dd className={styles.value}>{displayValue(branch.pin)}</dd>
          </div>

          <div className={styles.field}>
            <dt className={styles.label}>Address</dt>
            <dd className={styles.value}>{displayValue(branch.address)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Contact no</dt>
            <dd className={styles.value}>{displayValue(branch.contact_no)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Latitude</dt>
            <dd className={styles.value}>{displayValue(branch.lat)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Longitude</dt>
            <dd className={styles.value}>{displayValue(branch.long)}</dd>
          </div>

          <div className={styles.field}>
            <dt className={styles.label}>RO type</dt>
            <dd className={styles.value}>{displayValue(branch.ro_type_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>RO ownership type</dt>
            <dd className={styles.value}>{displayValue(branch.ro_ownership_type_id)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Menu card</dt>
            <dd className={styles.value}>{displayValue(branch.menu_card_id)}</dd>
          </div>

          <div className={styles.field}>
            <dt className={styles.label}>Account name</dt>
            <dd className={styles.value}>{displayValue(branch.account_name)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Account number</dt>
            <dd className={styles.value}>{displayValue(branch.account_number)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>IFSC</dt>
            <dd className={styles.value}>{displayValue(branch.ifsc)}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>UPI ID</dt>
            <dd className={styles.value}>{displayValue(branch.upi_id)}</dd>
          </div>

          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            <dd className={styles.value}>
              {branch.created_at ? new Date(branch.created_at).toLocaleString() : '—'}
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            <dd className={styles.value}>
              {branch.updated_at ? new Date(branch.updated_at).toLocaleString() : '—'}
            </dd>
          </div>
        </dl>
      </Card>

      <BranchFormModal open={isEditOpen} branch={branch} onClose={() => setIsEditOpen(false)} />

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete branch"
        message={`Are you sure you want to delete ${branch.branch_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
