import { StatusBadge } from '@/components/shared/StatusBadge'
import type { BosStoreStatus } from '@/features/bos-stores/types'

const TONE_BY_STATUS: Record<BosStoreStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<BosStoreStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function BosStoreStatusBadge({ status }: { status: BosStoreStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
