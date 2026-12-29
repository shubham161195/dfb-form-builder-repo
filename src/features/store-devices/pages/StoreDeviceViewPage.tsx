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
import { StoreDeviceStatusBadge } from '@/features/store-devices/components/StoreDeviceStatusBadge'
import { useDeleteStoreDeviceMutation, useStoreDeviceQuery } from '@/features/store-devices/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './StoreDeviceViewPage.module.css'

export default function StoreDeviceViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeDeviceQuery = useStoreDeviceQuery(id)
  const deleteMutation = useDeleteStoreDeviceMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.storeDevices, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeDevices, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (storeDeviceQuery.isLoading) {
    return <Loader fullHeight label="Loading store device..." />
  }

  if (storeDeviceQuery.isError || !storeDeviceQuery.data) {
    return (
      <ErrorState title="Store Device not found" description="This store device may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeDevices)}>Back to Store Devices</Button>
      </ErrorState>
    )
  }

  const storeDevice = storeDeviceQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(storeDevice.id)
    navigate(ROUTES.storeDevices, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(storeDevice.device_type)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.storeDeviceEdit(storeDevice.id))}>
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
        <DynamicRecordDetails formId="store-device-form" record={storeDevice} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StoreDeviceStatusBadge status={storeDevice.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{storeDevice.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{storeDevice.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete store device"
        message={`Are you sure you want to delete ${storeDevice.device_type}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
