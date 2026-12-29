import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateStoreDeviceMutation, useUpdateStoreDeviceMutation } from '@/features/store-devices/hooks'
import type { StoreDevice } from '@/features/store-devices/types'
import styles from './StoreDeviceFormModal.module.css'

type StoreDeviceFormModalProps = {
  open: boolean
  storeDevice?: StoreDevice | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "store-device-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function StoreDeviceFormModal({ open, storeDevice, onClose, asPage = false }: StoreDeviceFormModalProps) {
  const isEdit = Boolean(storeDevice)
  const createMutation = useCreateStoreDeviceMutation()
  const updateMutation = useUpdateStoreDeviceMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = storeDevice
    ? (Object.fromEntries(Object.entries(storeDevice).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (storeDevice) {
        await updateMutation.mutateAsync({ id: storeDevice.id, ...values })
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
          formId="store-device-form"
          entityId={storeDevice?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Store Device'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Store Device' : 'Add Store Device'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Store Device' : 'Add Store Device'}>
      {formContent}
    </Modal>
  )
}
