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
import { DemoFormTestingStatusBadge } from '@/features/demo-form-testings/components/DemoFormTestingStatusBadge'
import { useDeleteDemoFormTestingMutation, useDemoFormTestingQuery } from '@/features/demo-form-testings/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './DemoFormTestingViewPage.module.css'

export default function DemoFormTestingViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const demoFormTestingQuery = useDemoFormTestingQuery(id)
  const deleteMutation = useDeleteDemoFormTestingMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.demoFormTestings, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.demoFormTestings, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (demoFormTestingQuery.isLoading) {
    return <Loader fullHeight label="Loading demo form testing..." />
  }

  if (demoFormTestingQuery.isError || !demoFormTestingQuery.data) {
    return (
      <ErrorState title="Demo Form Testing not found" description="This demo form testing may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.demoFormTestings)}>Back to Demo Form Testings</Button>
      </ErrorState>
    )
  }

  const demoFormTesting = demoFormTestingQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(demoFormTesting.id)
    navigate(ROUTES.demoFormTestings, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(demoFormTesting.name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.demoFormTestingEdit(demoFormTesting.id))}>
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
        <DynamicRecordDetails formId="demo-form-testing-form" record={demoFormTesting} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <DemoFormTestingStatusBadge status={demoFormTesting.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{demoFormTesting.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{demoFormTesting.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete demo form testing"
        message={`Are you sure you want to delete ${demoFormTesting.name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
