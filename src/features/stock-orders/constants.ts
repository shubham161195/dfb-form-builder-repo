import type { StockOrderStatus } from '@/features/stock-orders/types'

export const STOCK_ORDER_STATUS_OPTIONS: Array<{ value: StockOrderStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getStockOrderStatusLabel(value: StockOrderStatus) {
  return STOCK_ORDER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

