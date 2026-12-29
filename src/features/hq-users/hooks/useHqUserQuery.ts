import { useQuery } from '@tanstack/react-query'
import { hqUserService } from '@/features/hq-users/services/hqUserService'
import { hqUsersKeys } from '@/features/hq-users/hooks/hqUsersKeys'

export function useHqUserQuery(id: string | undefined) {
  return useQuery({
    queryKey: hqUsersKeys.detail(id ?? ''),
    queryFn: () => hqUserService.getById(id as string),
    enabled: Boolean(id),
  })
}
