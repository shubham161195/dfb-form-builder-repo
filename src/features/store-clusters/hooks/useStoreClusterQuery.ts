import { useQuery } from '@tanstack/react-query'
import { storeClusterService } from '@/features/store-clusters/services/storeClusterService'
import { storeClustersKeys } from '@/features/store-clusters/hooks/storeClustersKeys'

export function useStoreClusterQuery(id: string | undefined) {
  return useQuery({
    queryKey: storeClustersKeys.detail(id ?? ''),
    queryFn: () => storeClusterService.getById(id as string),
    enabled: Boolean(id),
  })
}
