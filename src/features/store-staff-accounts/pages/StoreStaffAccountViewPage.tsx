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
import { StoreStaffAccountStatusBadge } from '@/features/store-staff-accounts/components/StoreStaffAccountStatusBadge'
import { useDeleteStoreStaffAccountMutation, useStoreStaffAccountQuery } from '@/features/store-staff-accounts/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './StoreStaffAccountViewPage.module.css'

export default function StoreStaffAccountViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeStaffAccountQuery = useStoreStaffAccountQuery(id)
  const deleteMutation = useDeleteStoreStaffAccountMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (storeStaffAccountQuery.isLoading) {
    return <Loader fullHeight label="Loading store staff account..." />
  }

  if (storeStaffAccountQuery.isError || !storeStaffAccountQuery.data) {
    return (
      <ErrorState title="Store Staff Account not found" description="This store staff account may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeStaffAccounts)}>Back to Store Staff Accounts</Button>
      </ErrorState>
    )
  }

  const storeStaffAccount = storeStaffAccountQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(storeStaffAccount.id)
    navigate(ROUTES.storeStaffAccounts, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(storeStaffAccount.staff_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.storeStaffAccountEdit(storeStaffAccount.id))}>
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
        <DynamicRecordDetails formId="store-staff-account-form" record={storeStaffAccount} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StoreStaffAccountStatusBadge status={storeStaffAccount.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{storeStaffAccount.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{storeStaffAccount.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete store staff account"
        message={`Are you sure you want to delete ${storeStaffAccount.staff_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
