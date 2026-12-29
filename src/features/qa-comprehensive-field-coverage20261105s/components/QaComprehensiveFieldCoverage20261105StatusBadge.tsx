import { StatusBadge } from '@/components/shared/StatusBadge'
import type { QaComprehensiveFieldCoverage20261105Status } from '@/features/qa-comprehensive-field-coverage20261105s/types'

const TONE_BY_STATUS: Record<QaComprehensiveFieldCoverage20261105Status, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<QaComprehensiveFieldCoverage20261105Status, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function QaComprehensiveFieldCoverage20261105StatusBadge({ status }: { status: QaComprehensiveFieldCoverage20261105Status }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
