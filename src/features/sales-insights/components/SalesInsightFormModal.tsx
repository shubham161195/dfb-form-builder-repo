import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateSalesInsightMutation, useUpdateSalesInsightMutation } from '@/features/sales-insights/hooks'
import type { SalesInsight } from '@/features/sales-insights/types'
import styles from './SalesInsightFormModal.module.css'

type SalesInsightFormModalProps = {
  open: boolean
  salesInsight?: SalesInsight | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "sales-insight-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function SalesInsightFormModal({ open, salesInsight, onClose, asPage = false }: SalesInsightFormModalProps) {
  const isEdit = Boolean(salesInsight)
  const createMutation = useCreateSalesInsightMutation()
  const updateMutation = useUpdateSalesInsightMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = salesInsight
    ? (Object.fromEntries(Object.entries(salesInsight).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (salesInsight) {
        await updateMutation.mutateAsync({ id: salesInsight.id, ...values })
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
          formId="sales-insight-form"
          entityId={salesInsight?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Sales Insight'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Sales Insight' : 'Add Sales Insight'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Sales Insight' : 'Add Sales Insight'}>
      {formContent}
    </Modal>
  )
}
