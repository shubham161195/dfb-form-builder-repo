import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateLocalCampaignMutation, useUpdateLocalCampaignMutation } from '@/features/local-campaigns/hooks'
import type { LocalCampaign } from '@/features/local-campaigns/types'
import styles from './LocalCampaignFormModal.module.css'

type LocalCampaignFormModalProps = {
  open: boolean
  localCampaign?: LocalCampaign | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "local-campaign-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function LocalCampaignFormModal({ open, localCampaign, onClose, asPage = false }: LocalCampaignFormModalProps) {
  const isEdit = Boolean(localCampaign)
  const createMutation = useCreateLocalCampaignMutation()
  const updateMutation = useUpdateLocalCampaignMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = localCampaign
    ? (Object.fromEntries(Object.entries(localCampaign).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (localCampaign) {
        await updateMutation.mutateAsync({ id: localCampaign.id, ...values })
      } else {
        await createMutation.mutateAsync(values)
      }
      onClose()
    } catch {
      // Failure is already surfaced via the mutation's onError toast; keep the modal open to correct.
    }
  }

  const formContent = open ? (
        <DynamicFormContainer
          formId="local-campaign-form"
          entityId={localCampaign?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Local Campaign'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Local Campaign' : 'Add Local Campaign'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Local Campaign' : 'Add Local Campaign'}>
      {formContent}
    </Modal>
  )
}
