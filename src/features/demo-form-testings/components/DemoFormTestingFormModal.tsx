import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateDemoFormTestingMutation, useUpdateDemoFormTestingMutation } from '@/features/demo-form-testings/hooks'
import type { DemoFormTesting } from '@/features/demo-form-testings/types'
import styles from './DemoFormTestingFormModal.module.css'

type DemoFormTestingFormModalProps = {
  open: boolean
  demoFormTesting?: DemoFormTesting | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "demo-form-testing-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function DemoFormTestingFormModal({ open, demoFormTesting, onClose, asPage = false }: DemoFormTestingFormModalProps) {
  const isEdit = Boolean(demoFormTesting)
  const createMutation = useCreateDemoFormTestingMutation()
  const updateMutation = useUpdateDemoFormTestingMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = demoFormTesting
    ? (Object.fromEntries(Object.entries(demoFormTesting).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (demoFormTesting) {
        await updateMutation.mutateAsync({ id: demoFormTesting.id, ...values })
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
          formId="demo-form-testing-form"
          entityId={demoFormTesting?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Demo Form Testing'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Demo Form Testing' : 'Add Demo Form Testing'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Demo Form Testing' : 'Add Demo Form Testing'}>
      {formContent}
    </Modal>
  )
}
