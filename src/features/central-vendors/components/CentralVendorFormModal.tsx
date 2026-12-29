import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateCentralVendorMutation, useUpdateCentralVendorMutation } from '@/features/central-vendors/hooks'
import type { CentralVendor } from '@/features/central-vendors/types'
import styles from './CentralVendorFormModal.module.css'

type CentralVendorFormModalProps = {
  open: boolean
  centralVendor?: CentralVendor | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "central-vendor-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function CentralVendorFormModal({ open, centralVendor, onClose, asPage = false }: CentralVendorFormModalProps) {
  const isEdit = Boolean(centralVendor)
  const createMutation = useCreateCentralVendorMutation()
  const updateMutation = useUpdateCentralVendorMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = centralVendor
    ? (Object.fromEntries(Object.entries(centralVendor).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (centralVendor) {
        await updateMutation.mutateAsync({ id: centralVendor.id, ...values })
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
          formId="central-vendor-form"
          entityId={centralVendor?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Central Vendor'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Central Vendor' : 'Add Central Vendor'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Central Vendor' : 'Add Central Vendor'}>
      {formContent}
    </Modal>
  )
}
