import type { OpsReportStatus } from '@/features/ops-reports/types'

export const OPS_REPORT_STATUS_OPTIONS: Array<{ value: OpsReportStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getOpsReportStatusLabel(value: OpsReportStatus) {
  return OPS_REPORT_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

