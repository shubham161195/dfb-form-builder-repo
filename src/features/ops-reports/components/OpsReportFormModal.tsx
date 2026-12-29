import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Modal } from '@/components/shared/Modal'
import { DynamicFormContainer } from '@/forms/DynamicFormContainer'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { useCreateOpsReportMutation, useUpdateOpsReportMutation } from '@/features/ops-reports/hooks'
import type { OpsReport } from '@/features/ops-reports/types'
import styles from './OpsReportFormModal.module.css'

type OpsReportFormModalProps = {
  open: boolean
  opsReport?: OpsReport | null
  onClose: () => void
  asPage?: boolean
}

// Add/Edit fields are fetched from the API at runtime (formId "ops-report-form") and rendered by
// the dynamic form engine — this module has no local opinion on what those fields are. Update
// the backend's form definition to change them, not this file.
export function OpsReportFormModal({ open, opsReport, onClose, asPage = false }: OpsReportFormModalProps) {
  const isEdit = Boolean(opsReport)
  const createMutation = useCreateOpsReportMutation()
  const updateMutation = useUpdateOpsReportMutation()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const initialData = opsReport
    ? (Object.fromEntries(Object.entries(opsReport).filter(([key]) => key !== 'id')) as Record<string, unknown>)
    : undefined

  const handleSubmit: DynamicFormSubmitHandler = async (values) => {
    try {
      if (opsReport) {
        await updateMutation.mutateAsync({ id: opsReport.id, ...values })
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
          formId="ops-report-form"
          entityId={opsReport?.id}
          initialData={initialData}
          onSubmit={handleSubmit}
        >
          <div className={styles.footer}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Save changes' : 'Create Ops Report'}
            </Button>
          </div>
        </DynamicFormContainer>
      ) : null
  return asPage ? (
    <div>
      <PageHeader title={isEdit ? 'Edit Ops Report' : 'Add Ops Report'} />
      <Card>{formContent}</Card>
    </div>
  ) : (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Ops Report' : 'Add Ops Report'}>
      {formContent}
    </Modal>
  )
}
