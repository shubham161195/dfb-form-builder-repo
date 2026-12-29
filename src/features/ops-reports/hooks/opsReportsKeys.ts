import type { OpsReportsListParams } from '@/features/ops-reports/types'

export const opsReportsKeys = {
  all: ['opsReports'] as const,
  lists: () => [...opsReportsKeys.all, 'list'] as const,
  list: (params: OpsReportsListParams) => [...opsReportsKeys.lists(), params] as const,
  activeLists: () => [...opsReportsKeys.all, 'active-list'] as const,
  activeList: (params: OpsReportsListParams) => [...opsReportsKeys.activeLists(), params] as const,
  details: () => [...opsReportsKeys.all, 'detail'] as const,
  detail: (id: string) => [...opsReportsKeys.details(), id] as const,
}
