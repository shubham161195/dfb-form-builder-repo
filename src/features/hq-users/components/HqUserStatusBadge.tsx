import { StatusBadge } from '@/components/shared/StatusBadge'
import type { HqUserStatus } from '@/features/hq-users/types'

const TONE_BY_STATUS: Record<HqUserStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<HqUserStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function HqUserStatusBadge({ status }: { status: HqUserStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
