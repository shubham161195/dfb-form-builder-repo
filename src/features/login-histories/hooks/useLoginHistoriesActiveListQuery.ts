import { useQuery } from '@tanstack/react-query'
import { loginHistoryService } from '@/features/login-histories/services/loginHistoryService'
import { loginHistoriesKeys } from '@/features/login-histories/hooks/loginHistoriesKeys'
import type { LoginHistoriesListParams } from '@/features/login-histories/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs loginHistories as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useLoginHistoriesActiveListQuery(params: LoginHistoriesListParams) {
  return useQuery({
    queryKey: loginHistoriesKeys.activeList(params),
    queryFn: () => loginHistoryService.activeList(params),
  })
}
