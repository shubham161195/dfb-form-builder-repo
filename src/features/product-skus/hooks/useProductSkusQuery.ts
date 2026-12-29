import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { productSkuService } from '@/features/product-skus/services/productSkuService'
import { productSkusKeys } from '@/features/product-skus/hooks/productSkusKeys'
import type { ProductSkusListParams } from '@/features/product-skus/types'

export function useProductSkusQuery(params: ProductSkusListParams) {
  return useQuery({
    queryKey: productSkusKeys.list(params),
    queryFn: () => productSkuService.list(params),
    placeholderData: keepPreviousData,
  })
}
