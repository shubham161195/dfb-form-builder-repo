import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StoreMasterStatus } from '@/features/store-masters/types'

const TONE_BY_STATUS: Record<StoreMasterStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<StoreMasterStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function StoreMasterStatusBadge({ status }: { status: StoreMasterStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
