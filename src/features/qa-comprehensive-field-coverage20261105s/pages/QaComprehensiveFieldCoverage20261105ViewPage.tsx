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
import { QaComprehensiveFieldCoverage20261105StatusBadge } from '@/features/qa-comprehensive-field-coverage20261105s/components/QaComprehensiveFieldCoverage20261105StatusBadge'
import { useDeleteQaComprehensiveFieldCoverage20261105Mutation, useQaComprehensiveFieldCoverage20261105Query } from '@/features/qa-comprehensive-field-coverage20261105s/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './QaComprehensiveFieldCoverage20261105ViewPage.module.css'

export default function QaComprehensiveFieldCoverage20261105ViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qaComprehensiveFieldCoverage20261105Query = useQaComprehensiveFieldCoverage20261105Query(id)
  const deleteMutation = useDeleteQaComprehensiveFieldCoverage20261105Mutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (qaComprehensiveFieldCoverage20261105Query.isLoading) {
    return <Loader fullHeight label="Loading qa comprehensive field coverage20261105..." />
  }

  if (qaComprehensiveFieldCoverage20261105Query.isError || !qaComprehensiveFieldCoverage20261105Query.data) {
    return (
      <ErrorState title="Qa Comprehensive Field Coverage20261105 not found" description="This qa comprehensive field coverage20261105 may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105s)}>Back to Qa Comprehensive Field Coverage20261105s</Button>
      </ErrorState>
    )
  }

  const qaComprehensiveFieldCoverage20261105 = qaComprehensiveFieldCoverage20261105Query.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(qaComprehensiveFieldCoverage20261105.id)
    navigate(ROUTES.qaComprehensiveFieldCoverage20261105s, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(qaComprehensiveFieldCoverage20261105.state)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105Edit(qaComprehensiveFieldCoverage20261105.id))}>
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
        <DynamicRecordDetails formId="qa-comprehensive-field-coverage-2026-11-05-form" record={qaComprehensiveFieldCoverage20261105} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <QaComprehensiveFieldCoverage20261105StatusBadge status={qaComprehensiveFieldCoverage20261105.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{qaComprehensiveFieldCoverage20261105.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{qaComprehensiveFieldCoverage20261105.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete qa comprehensive field coverage20261105"
        message={`Are you sure you want to delete ${qaComprehensiveFieldCoverage20261105.state}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
