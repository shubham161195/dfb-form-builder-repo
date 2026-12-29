import type { StockOrdersListParams } from '@/features/stock-orders/types'

export const stockOrdersKeys = {
  all: ['stockOrders'] as const,
  lists: () => [...stockOrdersKeys.all, 'list'] as const,
  list: (params: StockOrdersListParams) => [...stockOrdersKeys.lists(), params] as const,
  activeLists: () => [...stockOrdersKeys.all, 'active-list'] as const,
  activeList: (params: StockOrdersListParams) => [...stockOrdersKeys.activeLists(), params] as const,
  details: () => [...stockOrdersKeys.all, 'detail'] as const,
  detail: (id: string) => [...stockOrdersKeys.details(), id] as const,
}
