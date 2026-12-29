import { useQuery } from '@tanstack/react-query'
import { stockOrderService } from '@/features/stock-orders/services/stockOrderService'
import { stockOrdersKeys } from '@/features/stock-orders/hooks/stockOrdersKeys'

export function useStockOrderQuery(id: string | undefined) {
  return useQuery({
    queryKey: stockOrdersKeys.detail(id ?? ''),
    queryFn: () => stockOrderService.getById(id as string),
    enabled: Boolean(id),
  })
}
