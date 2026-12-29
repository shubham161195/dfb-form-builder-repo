import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateCafeRecipeMutation, useUpdateCafeRecipeMutation } from '@/features/cafe-recipes/hooks'
import type { CafeRecipe } from '@/features/cafe-recipes/types'
import styles from './CafeRecipeFormModal.module.css'

type CafeRecipeFormModalProps = {
  open: boolean
  cafeRecipe?: CafeRecipe | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "cafe-recipe-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function CafeRecipeFormModal({ open, cafeRecipe, onClose, asPage = false }: CafeRecipeFormModalProps) {
  const isEdit = Boolean(cafeRecipe)
  const createMutation = useCreateCafeRecipeMutation()
  const updateMutation = useUpdateCafeRecipeMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = cafeRecipe
    ? (Object.fromEntries(Object.entries(cafeRecipe).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (cafeRecipe) {
        await updateMutation.mutateAsync({ id: cafeRecipe.id, ...values })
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
          formId="cafe-recipe-form"
          entityId={cafeRecipe?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Cafe Recipe'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Cafe Recipe' : 'Add Cafe Recipe'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Cafe Recipe' : 'Add Cafe Recipe'}>
      {formContent}
    </Modal>
  )
}
