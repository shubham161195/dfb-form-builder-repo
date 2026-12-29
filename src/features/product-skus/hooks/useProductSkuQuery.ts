import { useQuery } from '@tanstack/react-query'
import { productSkuService } from '@/features/product-skus/services/productSkuService'
import { productSkusKeys } from '@/features/product-skus/hooks/productSkusKeys'

export function useProductSkuQuery(id: string | undefined) {
  return useQuery({
    queryKey: productSkusKeys.detail(id ?? ''),
    queryFn: () => productSkuService.getById(id as string),
    enabled: Boolean(id),
  })
}
