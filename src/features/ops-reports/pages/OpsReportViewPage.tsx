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
import { OpsReportStatusBadge } from '@/features/ops-reports/components/OpsReportStatusBadge'
import { useDeleteOpsReportMutation, useOpsReportQuery } from '@/features/ops-reports/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './OpsReportViewPage.module.css'

export default function OpsReportViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const opsReportQuery = useOpsReportQuery(id)
  const deleteMutation = useDeleteOpsReportMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.opsReports, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.opsReports, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (opsReportQuery.isLoading) {
    return <Loader fullHeight label="Loading ops report..." />
  }

  if (opsReportQuery.isError || !opsReportQuery.data) {
    return (
      <ErrorState title="Ops Report not found" description="This ops report may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.opsReports)}>Back to Ops Reports</Button>
      </ErrorState>
    )
  }

  const opsReport = opsReportQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(opsReport.id)
    navigate(ROUTES.opsReports, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(opsReport.report_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.opsReportEdit(opsReport.id))}>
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
        <DynamicRecordDetails formId="ops-report-form" record={opsReport} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <OpsReportStatusBadge status={opsReport.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{opsReport.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{opsReport.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete ops report"
        message={`Are you sure you want to delete ${opsReport.report_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
