import type { ProductSkuStatus } from '@/features/product-skus/types'

export const PRODUCT_SKU_STATUS_OPTIONS: Array<{ value: ProductSkuStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getProductSkuStatusLabel(value: ProductSkuStatus) {
  return PRODUCT_SKU_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

