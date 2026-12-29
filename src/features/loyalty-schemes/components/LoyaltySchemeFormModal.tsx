import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateLoyaltySchemeMutation, useUpdateLoyaltySchemeMutation } from '@/features/loyalty-schemes/hooks'
import type { LoyaltyScheme } from '@/features/loyalty-schemes/types'
import styles from './LoyaltySchemeFormModal.module.css'

type LoyaltySchemeFormModalProps = {
  open: boolean
  loyaltyScheme?: LoyaltyScheme | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "loyalty-scheme-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function LoyaltySchemeFormModal({ open, loyaltyScheme, onClose, asPage = false }: LoyaltySchemeFormModalProps) {
  const isEdit = Boolean(loyaltyScheme)
  const createMutation = useCreateLoyaltySchemeMutation()
  const updateMutation = useUpdateLoyaltySchemeMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = loyaltyScheme
    ? (Object.fromEntries(Object.entries(loyaltyScheme).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (loyaltyScheme) {
        await updateMutation.mutateAsync({ id: loyaltyScheme.id, ...values })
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
          formId="loyalty-scheme-form"
          entityId={loyaltyScheme?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Loyalty Scheme'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Loyalty Scheme' : 'Add Loyalty Scheme'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Loyalty Scheme' : 'Add Loyalty Scheme'}>
      {formContent}
    </Modal>
  )
}
