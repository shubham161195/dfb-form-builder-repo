import { useQuery } from '@tanstack/react-query'
import { storeMasterService } from '@/features/store-masters/services/storeMasterService'
import { storeMastersKeys } from '@/features/store-masters/hooks/storeMastersKeys'
import type { StoreMastersListParams } from '@/features/store-masters/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs storeMasters as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useStoreMastersActiveListQuery(params: StoreMastersListParams) {
  return useQuery({
    queryKey: storeMastersKeys.activeList(params),
    queryFn: () => storeMasterService.activeList(params),
  })
}
