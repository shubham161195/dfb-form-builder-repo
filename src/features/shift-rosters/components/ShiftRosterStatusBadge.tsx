import { StatusBadge } from '@/components/shared/StatusBadge'
import type { ShiftRosterStatus } from '@/features/shift-rosters/types'

const TONE_BY_STATUS: Record<ShiftRosterStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<ShiftRosterStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function ShiftRosterStatusBadge({ status }: { status: ShiftRosterStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
