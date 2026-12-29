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
import { HqUserStatusBadge } from '@/features/hq-users/components/HqUserStatusBadge'
import { useDeleteHqUserMutation, useHqUserQuery } from '@/features/hq-users/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './HqUserViewPage.module.css'

export default function HqUserViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const hqUserQuery = useHqUserQuery(id)
  const deleteMutation = useDeleteHqUserMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.hqUsers, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.hqUsers, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (hqUserQuery.isLoading) {
    return <Loader fullHeight label="Loading hq user..." />
  }

  if (hqUserQuery.isError || !hqUserQuery.data) {
    return (
      <ErrorState title="Hq User not found" description="This hq user may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.hqUsers)}>Back to Hq Users</Button>
      </ErrorState>
    )
  }

  const hqUser = hqUserQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(hqUser.id)
    navigate(ROUTES.hqUsers, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(hqUser.full_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.hqUserEdit(hqUser.id))}>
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
        <DynamicRecordDetails formId="hq-user-form" record={hqUser} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <HqUserStatusBadge status={hqUser.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{hqUser.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{hqUser.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete hq user"
        message={`Are you sure you want to delete ${hqUser.full_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
