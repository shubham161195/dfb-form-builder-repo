import { StatusBadge } from '@/components/shared/StatusBadge'
import type { OpsReportStatus } from '@/features/ops-reports/types'

const TONE_BY_STATUS: Record<OpsReportStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<OpsReportStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function OpsReportStatusBadge({ status }: { status: OpsReportStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
