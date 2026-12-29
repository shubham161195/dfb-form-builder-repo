import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StockOrderStatus } from '@/features/stock-orders/types'

const TONE_BY_STATUS: Record<StockOrderStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<StockOrderStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function StockOrderStatusBadge({ status }: { status: StockOrderStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
