import { useQuery } from '@tanstack/react-query'
import { hqUserService } from '@/features/hq-users/services/hqUserService'
import { hqUsersKeys } from '@/features/hq-users/hooks/hqUsersKeys'
import type { HqUsersListParams } from '@/features/hq-users/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs hqUsers as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useHqUsersActiveListQuery(params: HqUsersListParams) {
  return useQuery({
    queryKey: hqUsersKeys.activeList(params),
    queryFn: () => hqUserService.activeList(params),
  })
}
