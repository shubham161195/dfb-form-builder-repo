import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { hqUserService } from '@/features/hq-users/services/hqUserService'
import { hqUsersKeys } from '@/features/hq-users/hooks/hqUsersKeys'
import type { HqUsersListParams } from '@/features/hq-users/types'

export function useHqUsersQuery(params: HqUsersListParams) {
  return useQuery({
    queryKey: hqUsersKeys.list(params),
    queryFn: () => hqUserService.list(params),
    placeholderData: keepPreviousData,
  })
}
