import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { loginHistoryService } from '@/features/login-histories/services/loginHistoryService'
import { loginHistoriesKeys } from '@/features/login-histories/hooks/loginHistoriesKeys'
import type { LoginHistoriesListParams } from '@/features/login-histories/types'

export function useLoginHistoriesQuery(params: LoginHistoriesListParams) {
  return useQuery({
    queryKey: loginHistoriesKeys.list(params),
    queryFn: () => loginHistoryService.list(params),
    placeholderData: keepPreviousData,
  })
}
