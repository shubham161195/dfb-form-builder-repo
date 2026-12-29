import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateStockOrderMutation, useUpdateStockOrderMutation } from '@/features/stock-orders/hooks'
import type { StockOrder } from '@/features/stock-orders/types'
import styles from './StockOrderFormModal.module.css'

type StockOrderFormModalProps = {
  open: boolean
  stockOrder?: StockOrder | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "stock-order-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function StockOrderFormModal({ open, stockOrder, onClose, asPage = false }: StockOrderFormModalProps) {
  const isEdit = Boolean(stockOrder)
  const createMutation = useCreateStockOrderMutation()
  const updateMutation = useUpdateStockOrderMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = stockOrder
    ? (Object.fromEntries(Object.entries(stockOrder).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (stockOrder) {
        await updateMutation.mutateAsync({ id: stockOrder.id, ...values })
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
          formId="stock-order-form"
          entityId={stockOrder?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Stock Order'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Stock Order' : 'Add Stock Order'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Stock Order' : 'Add Stock Order'}>
      {formContent}
    </Modal>
  )
}
