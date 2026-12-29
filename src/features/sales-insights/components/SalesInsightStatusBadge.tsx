import { StatusBadge } from '@/components/shared/StatusBadge'
import type { SalesInsightStatus } from '@/features/sales-insights/types'

const TONE_BY_STATUS: Record<SalesInsightStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<SalesInsightStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function SalesInsightStatusBadge({ status }: { status: SalesInsightStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
