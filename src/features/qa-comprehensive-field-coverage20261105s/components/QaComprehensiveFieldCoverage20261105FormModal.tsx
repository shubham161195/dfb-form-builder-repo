import { useMemo } from 'react'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateQaComprehensiveFieldCoverage20261105Mutation, useUpdateQaComprehensiveFieldCoverage20261105Mutation } from '@/features/qa-comprehensive-field-coverage20261105s/hooks'
import type { QaComprehensiveFieldCoverage20261105 } from '@/features/qa-comprehensive-field-coverage20261105s/types'
import styles from './QaComprehensiveFieldCoverage20261105FormModal.module.css'

type QaComprehensiveFieldCoverage20261105FormModalProps = {
  open: boolean
  qaComprehensiveFieldCoverage20261105?: QaComprehensiveFieldCoverage20261105 | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "qa-comprehensive-field-coverage-2026-11-05-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function QaComprehensiveFieldCoverage20261105FormModal({ open, qaComprehensiveFieldCoverage20261105, onClose, asPage = false }: QaComprehensiveFieldCoverage20261105FormModalProps) {
  const isEdit = Boolean(qaComprehensiveFieldCoverage20261105)
  const createMutation = useCreateQaComprehensiveFieldCoverage20261105Mutation()
  const updateMutation = useUpdateQaComprehensiveFieldCoverage20261105Mutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = useMemo(() => (
    qaComprehensiveFieldCoverage20261105
      ? (Object.fromEntries(Object.entries(qaComprehensiveFieldCoverage20261105).filter(([key]) => key !== 'id')) as Record<string, unknown>)
      : undefined
  ), [qaComprehensiveFieldCoverage20261105])

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (qaComprehensiveFieldCoverage20261105) {
        await updateMutation.mutateAsync({ id: qaComprehensiveFieldCoverage20261105.id, ...values })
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
          formId="qa-comprehensive-field-coverage-2026-11-05-form"
          entityId={qaComprehensiveFieldCoverage20261105?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Qa Comprehensive Field Coverage20261105'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Qa Comprehensive Field Coverage20261105' : 'Add Qa Comprehensive Field Coverage20261105'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Qa Comprehensive Field Coverage20261105' : 'Add Qa Comprehensive Field Coverage20261105'}>
      {formContent}
    </Modal>
  )
}
