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
import { LocalCampaignStatusBadge } from '@/features/local-campaigns/components/LocalCampaignStatusBadge'
import { useDeleteLocalCampaignMutation, useLocalCampaignQuery } from '@/features/local-campaigns/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './LocalCampaignViewPage.module.css'

export default function LocalCampaignViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const localCampaignQuery = useLocalCampaignQuery(id)
  const deleteMutation = useDeleteLocalCampaignMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.localCampaigns, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.localCampaigns, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (localCampaignQuery.isLoading) {
    return <Loader fullHeight label="Loading local campaign..." />
  }

  if (localCampaignQuery.isError || !localCampaignQuery.data) {
    return (
      <ErrorState title="Local Campaign not found" description="This local campaign may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.localCampaigns)}>Back to Local Campaigns</Button>
      </ErrorState>
    )
  }

  const localCampaign = localCampaignQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(localCampaign.id)
    navigate(ROUTES.localCampaigns, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(localCampaign.offer_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.localCampaignEdit(localCampaign.id))}>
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
        <DynamicRecordDetails formId="local-campaign-form" record={localCampaign} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <LocalCampaignStatusBadge status={localCampaign.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{localCampaign.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{localCampaign.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete local campaign"
        message={`Are you sure you want to delete ${localCampaign.offer_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
