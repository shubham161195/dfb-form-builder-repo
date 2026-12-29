import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { storeClusterService } from '@/features/store-clusters/services/storeClusterService'
import { storeClustersKeys } from '@/features/store-clusters/hooks/storeClustersKeys'
import type { StoreClustersListParams } from '@/features/store-clusters/types'

export function useStoreClustersQuery(params: StoreClustersListParams) {
  return useQuery({
    queryKey: storeClustersKeys.list(params),
    queryFn: () => storeClusterService.list(params),
    placeholderData: keepPreviousData,
  })
}
