import { useQuery } from '@tanstack/react-query'
import { storeClusterService } from '@/features/store-clusters/services/storeClusterService'
import { storeClustersKeys } from '@/features/store-clusters/hooks/storeClustersKeys'
import type { StoreClustersListParams } from '@/features/store-clusters/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs storeClusters as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useStoreClustersActiveListQuery(params: StoreClustersListParams) {
  return useQuery({
    queryKey: storeClustersKeys.activeList(params),
    queryFn: () => storeClusterService.activeList(params),
  })
}
