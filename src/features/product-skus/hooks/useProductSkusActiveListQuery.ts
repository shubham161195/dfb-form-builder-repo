import { useQuery } from '@tanstack/react-query'
import { productSkuService } from '@/features/product-skus/services/productSkuService'
import { productSkusKeys } from '@/features/product-skus/hooks/productSkusKeys'
import type { ProductSkusListParams } from '@/features/product-skus/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs productSkus as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useProductSkusActiveListQuery(params: ProductSkusListParams) {
  return useQuery({
    queryKey: productSkusKeys.activeList(params),
    queryFn: () => productSkuService.activeList(params),
  })
}
