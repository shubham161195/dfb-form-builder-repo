import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { stockOrderService } from '@/features/stock-orders/services/stockOrderService'
import { stockOrdersKeys } from '@/features/stock-orders/hooks/stockOrdersKeys'
import type { StockOrdersListParams } from '@/features/stock-orders/types'

export function useStockOrdersQuery(params: StockOrdersListParams) {
  return useQuery({
    queryKey: stockOrdersKeys.list(params),
    queryFn: () => stockOrderService.list(params),
    placeholderData: keepPreviousData,
  })
}
