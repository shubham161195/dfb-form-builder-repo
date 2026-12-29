import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateShiftRosterMutation, useUpdateShiftRosterMutation } from '@/features/shift-rosters/hooks'
import type { ShiftRoster } from '@/features/shift-rosters/types'
import styles from './ShiftRosterFormModal.module.css'

type ShiftRosterFormModalProps = {
  open: boolean
  shiftRoster?: ShiftRoster | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "shift-roster-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function ShiftRosterFormModal({ open, shiftRoster, onClose, asPage = false }: ShiftRosterFormModalProps) {
  const isEdit = Boolean(shiftRoster)
  const createMutation = useCreateShiftRosterMutation()
  const updateMutation = useUpdateShiftRosterMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = shiftRoster
    ? (Object.fromEntries(Object.entries(shiftRoster).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (shiftRoster) {
        await updateMutation.mutateAsync({ id: shiftRoster.id, ...values })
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
          formId="shift-roster-form"
          entityId={shiftRoster?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Shift Roster'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Shift Roster' : 'Add Shift Roster'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Shift Roster' : 'Add Shift Roster'}>
      {formContent}
    </Modal>
  )
}
