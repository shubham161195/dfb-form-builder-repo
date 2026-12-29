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
import { ShiftRosterStatusBadge } from '@/features/shift-rosters/components/ShiftRosterStatusBadge'
import { useDeleteShiftRosterMutation, useShiftRosterQuery } from '@/features/shift-rosters/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './ShiftRosterViewPage.module.css'

export default function ShiftRosterViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const shiftRosterQuery = useShiftRosterQuery(id)
  const deleteMutation = useDeleteShiftRosterMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.shiftRosters, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.shiftRosters, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (shiftRosterQuery.isLoading) {
    return <Loader fullHeight label="Loading shift roster..." />
  }

  if (shiftRosterQuery.isError || !shiftRosterQuery.data) {
    return (
      <ErrorState title="Shift Roster not found" description="This shift roster may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.shiftRosters)}>Back to Shift Rosters</Button>
      </ErrorState>
    )
  }

  const shiftRoster = shiftRosterQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(shiftRoster.id)
    navigate(ROUTES.shiftRosters, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(shiftRoster.staff_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.shiftRosterEdit(shiftRoster.id))}>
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
        <DynamicRecordDetails formId="shift-roster-form" record={shiftRoster} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <ShiftRosterStatusBadge status={shiftRoster.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{shiftRoster.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{shiftRoster.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete shift roster"
        message={`Are you sure you want to delete ${shiftRoster.staff_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
