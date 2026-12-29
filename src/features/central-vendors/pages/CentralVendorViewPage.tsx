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
import { CentralVendorStatusBadge } from '@/features/central-vendors/components/CentralVendorStatusBadge'
import { useDeleteCentralVendorMutation, useCentralVendorQuery } from '@/features/central-vendors/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './CentralVendorViewPage.module.css'

export default function CentralVendorViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const centralVendorQuery = useCentralVendorQuery(id)
  const deleteMutation = useDeleteCentralVendorMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.centralVendors, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.centralVendors, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (centralVendorQuery.isLoading) {
    return <Loader fullHeight label="Loading central vendor..." />
  }

  if (centralVendorQuery.isError || !centralVendorQuery.data) {
    return (
      <ErrorState title="Central Vendor not found" description="This central vendor may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.centralVendors)}>Back to Central Vendors</Button>
      </ErrorState>
    )
  }

  const centralVendor = centralVendorQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(centralVendor.id)
    navigate(ROUTES.centralVendors, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(centralVendor.vendor_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.centralVendorEdit(centralVendor.id))}>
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
        <DynamicRecordDetails formId="central-vendor-form" record={centralVendor} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <CentralVendorStatusBadge status={centralVendor.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{centralVendor.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{centralVendor.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete central vendor"
        message={`Are you sure you want to delete ${centralVendor.vendor_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
