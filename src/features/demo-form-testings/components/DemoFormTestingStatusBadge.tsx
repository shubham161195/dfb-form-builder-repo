import { StatusBadge } from '@/components/shared/StatusBadge'
import type { DemoFormTestingStatus } from '@/features/demo-form-testings/types'

const TONE_BY_STATUS: Record<DemoFormTestingStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<DemoFormTestingStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function DemoFormTestingStatusBadge({ status }: { status: DemoFormTestingStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
