import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateProductSkuMutation, useUpdateProductSkuMutation } from '@/features/product-skus/hooks'
import type { ProductSku } from '@/features/product-skus/types'
import styles from './ProductSkuFormModal.module.css'

type ProductSkuFormModalProps = {
  open: boolean
  productSku?: ProductSku | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "product-sku-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function ProductSkuFormModal({ open, productSku, onClose, asPage = false }: ProductSkuFormModalProps) {
  const isEdit = Boolean(productSku)
  const createMutation = useCreateProductSkuMutation()
  const updateMutation = useUpdateProductSkuMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = productSku
    ? (Object.fromEntries(Object.entries(productSku).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (productSku) {
        await updateMutation.mutateAsync({ id: productSku.id, ...values })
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
          formId="product-sku-form"
          entityId={productSku?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Product Sku'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Product Sku' : 'Add Product Sku'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Product Sku' : 'Add Product Sku'}>
      {formContent}
    </Modal>
  )
}
