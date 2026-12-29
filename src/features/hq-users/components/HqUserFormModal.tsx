import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateHqUserMutation, useUpdateHqUserMutation } from '@/features/hq-users/hooks'
import type { HqUser } from '@/features/hq-users/types'
import styles from './HqUserFormModal.module.css'

type HqUserFormModalProps = {
  open: boolean
  hqUser?: HqUser | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "hq-user-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function HqUserFormModal({ open, hqUser, onClose, asPage = false }: HqUserFormModalProps) {
  const isEdit = Boolean(hqUser)
  const createMutation = useCreateHqUserMutation()
  const updateMutation = useUpdateHqUserMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = hqUser
    ? (Object.fromEntries(Object.entries(hqUser).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (hqUser) {
        await updateMutation.mutateAsync({ id: hqUser.id, ...values })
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
          formId="hq-user-form"
          entityId={hqUser?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Hq User'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Hq User' : 'Add Hq User'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Hq User' : 'Add Hq User'}>
      {formContent}
    </Modal>
  )
}
