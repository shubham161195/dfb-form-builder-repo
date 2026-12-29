import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StoreClusterStatus } from '@/features/store-clusters/types'

const TONE_BY_STATUS: Record<StoreClusterStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<StoreClusterStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function StoreClusterStatusBadge({ status }: { status: StoreClusterStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
