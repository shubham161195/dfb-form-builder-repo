import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreatePricePlanMutation, useUpdatePricePlanMutation } from '@/features/price-plans/hooks'
import type { PricePlan } from '@/features/price-plans/types'
import styles from './PricePlanFormModal.module.css'

type PricePlanFormModalProps = {
  open: boolean
  pricePlan?: PricePlan | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "price-plan-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function PricePlanFormModal({ open, pricePlan, onClose, asPage = false }: PricePlanFormModalProps) {
  const isEdit = Boolean(pricePlan)
  const createMutation = useCreatePricePlanMutation()
  const updateMutation = useUpdatePricePlanMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = pricePlan
    ? (Object.fromEntries(Object.entries(pricePlan).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (pricePlan) {
        await updateMutation.mutateAsync({ id: pricePlan.id, ...values })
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
          formId="price-plan-form"
          entityId={pricePlan?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Price Plan'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Price Plan' : 'Add Price Plan'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Price Plan' : 'Add Price Plan'}>
      {formContent}
    </Modal>
  )
}
