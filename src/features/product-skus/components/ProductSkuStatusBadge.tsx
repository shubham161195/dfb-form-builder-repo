import { StatusBadge } from '@/components/shared/StatusBadge'
import type { ProductSkuStatus } from '@/features/product-skus/types'

const TONE_BY_STATUS: Record<ProductSkuStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<ProductSkuStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function ProductSkuStatusBadge({ status }: { status: ProductSkuStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
