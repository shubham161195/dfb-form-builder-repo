import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateStoreStaffAccountMutation, useUpdateStoreStaffAccountMutation } from '@/features/store-staff-accounts/hooks'
import type { StoreStaffAccount } from '@/features/store-staff-accounts/types'
import styles from './StoreStaffAccountFormModal.module.css'

type StoreStaffAccountFormModalProps = {
  open: boolean
  storeStaffAccount?: StoreStaffAccount | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "store-staff-account-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function StoreStaffAccountFormModal({ open, storeStaffAccount, onClose, asPage = false }: StoreStaffAccountFormModalProps) {
  const isEdit = Boolean(storeStaffAccount)
  const createMutation = useCreateStoreStaffAccountMutation()
  const updateMutation = useUpdateStoreStaffAccountMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = storeStaffAccount
    ? (Object.fromEntries(Object.entries(storeStaffAccount).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (storeStaffAccount) {
        await updateMutation.mutateAsync({ id: storeStaffAccount.id, ...values })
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
          formId="store-staff-account-form"
          entityId={storeStaffAccount?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Store Staff Account'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Store Staff Account' : 'Add Store Staff Account'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Store Staff Account' : 'Add Store Staff Account'}>
      {formContent}
    </Modal>
  )
}
