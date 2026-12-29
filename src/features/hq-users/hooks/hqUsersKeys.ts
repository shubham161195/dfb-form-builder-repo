import type { HqUsersListParams } from '@/features/hq-users/types'

export const hqUsersKeys = {
  all: ['hqUsers'] as const,
  lists: () => [...hqUsersKeys.all, 'list'] as const,
  list: (params: HqUsersListParams) => [...hqUsersKeys.lists(), params] as const,
  activeLists: () => [...hqUsersKeys.all, 'active-list'] as const,
  activeList: (params: HqUsersListParams) => [...hqUsersKeys.activeLists(), params] as const,
  details: () => [...hqUsersKeys.all, 'detail'] as const,
  detail: (id: string) => [...hqUsersKeys.details(), id] as const,
}
