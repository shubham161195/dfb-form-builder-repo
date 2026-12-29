import type { DemoFormTestingsListParams } from '@/features/demo-form-testings/types'

export const demoFormTestingsKeys = {
  all: ['demoFormTestings'] as const,
  lists: () => [...demoFormTestingsKeys.all, 'list'] as const,
  list: (params: DemoFormTestingsListParams) => [...demoFormTestingsKeys.lists(), params] as const,
  activeLists: () => [...demoFormTestingsKeys.all, 'active-list'] as const,
  activeList: (params: DemoFormTestingsListParams) => [...demoFormTestingsKeys.activeLists(), params] as const,
  details: () => [...demoFormTestingsKeys.all, 'detail'] as const,
  detail: (id: string) => [...demoFormTestingsKeys.details(), id] as const,
}
