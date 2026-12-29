import type { LoginHistoriesListParams } from '@/features/login-histories/types'

export const loginHistoriesKeys = {
  all: ['loginHistories'] as const,
  lists: () => [...loginHistoriesKeys.all, 'list'] as const,
  list: (params: LoginHistoriesListParams) => [...loginHistoriesKeys.lists(), params] as const,
  activeLists: () => [...loginHistoriesKeys.all, 'active-list'] as const,
  activeList: (params: LoginHistoriesListParams) => [...loginHistoriesKeys.activeLists(), params] as const,
}
