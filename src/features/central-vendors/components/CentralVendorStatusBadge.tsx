import { StatusBadge } from '@/components/shared/StatusBadge'
import type { CentralVendorStatus } from '@/features/central-vendors/types'

const TONE_BY_STATUS: Record<CentralVendorStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<CentralVendorStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function CentralVendorStatusBadge({ status }: { status: CentralVendorStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
