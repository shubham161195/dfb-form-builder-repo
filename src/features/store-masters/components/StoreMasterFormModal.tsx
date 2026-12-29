import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateStoreMasterMutation, useUpdateStoreMasterMutation } from '@/features/store-masters/hooks'
import type { StoreMaster } from '@/features/store-masters/types'
import styles from './StoreMasterFormModal.module.css'

type StoreMasterFormModalProps = {
  open: boolean
  storeMaster?: StoreMaster | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "store-master-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function StoreMasterFormModal({ open, storeMaster, onClose, asPage = false }: StoreMasterFormModalProps) {
  const isEdit = Boolean(storeMaster)
  const createMutation = useCreateStoreMasterMutation()
  const updateMutation = useUpdateStoreMasterMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = storeMaster
    ? (Object.fromEntries(Object.entries(storeMaster).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (storeMaster) {
        await updateMutation.mutateAsync({ id: storeMaster.id, ...values })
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
          formId="store-master-form"
          entityId={storeMaster?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Store Master'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Store Master' : 'Add Store Master'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Store Master' : 'Add Store Master'}>
      {formContent}
    </Modal>
  )
}
