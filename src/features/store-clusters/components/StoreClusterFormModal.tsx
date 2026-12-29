import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateStoreClusterMutation, useUpdateStoreClusterMutation } from '@/features/store-clusters/hooks'
import type { StoreCluster } from '@/features/store-clusters/types'
import styles from './StoreClusterFormModal.module.css'

type StoreClusterFormModalProps = {
  open: boolean
  storeCluster?: StoreCluster | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "store-cluster-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function StoreClusterFormModal({ open, storeCluster, onClose, asPage = false }: StoreClusterFormModalProps) {
  const isEdit = Boolean(storeCluster)
  const createMutation = useCreateStoreClusterMutation()
  const updateMutation = useUpdateStoreClusterMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = storeCluster
    ? (Object.fromEntries(Object.entries(storeCluster).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (storeCluster) {
        await updateMutation.mutateAsync({ id: storeCluster.id, ...values })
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
          formId="store-cluster-form"
          entityId={storeCluster?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Store Cluster'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Store Cluster' : 'Add Store Cluster'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Store Cluster' : 'Add Store Cluster'}>
      {formContent}
    </Modal>
  )
}
