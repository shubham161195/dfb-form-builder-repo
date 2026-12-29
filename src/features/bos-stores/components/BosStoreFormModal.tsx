import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateBosStoreMutation, useUpdateBosStoreMutation } from '@/features/bos-stores/hooks'
import type { BosStore } from '@/features/bos-stores/types'
import styles from './BosStoreFormModal.module.css'

type BosStoreFormModalProps = {
  open: boolean
  bosStore?: BosStore | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "bos-store-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function BosStoreFormModal({ open, bosStore, onClose, asPage = false }: BosStoreFormModalProps) {
  const isEdit = Boolean(bosStore)
  const createMutation = useCreateBosStoreMutation()
  const updateMutation = useUpdateBosStoreMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = bosStore
    ? (Object.fromEntries(Object.entries(bosStore).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (bosStore) {
        await updateMutation.mutateAsync({ id: bosStore.id, ...values })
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
          formId="bos-store-form"
          entityId={bosStore?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Bos Store'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Bos Store' : 'Add Bos Store'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Bos Store' : 'Add Bos Store'}>
      {formContent}
    </Modal>
  )
}
