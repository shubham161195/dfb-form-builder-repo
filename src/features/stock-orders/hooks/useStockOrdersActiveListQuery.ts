import { useQuery } from '@tanstack/react-query'
import { stockOrderService } from '@/features/stock-orders/services/stockOrderService'
import { stockOrdersKeys } from '@/features/stock-orders/hooks/stockOrdersKeys'
import type { StockOrdersListParams } from '@/features/stock-orders/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs stockOrders as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useStockOrdersActiveListQuery(params: StockOrdersListParams) {
  return useQuery({
    queryKey: stockOrdersKeys.activeList(params),
    queryFn: () => stockOrderService.activeList(params),
  })
}
