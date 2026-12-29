import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { opsReportService } from '@/features/ops-reports/services/opsReportService'
import { opsReportsKeys } from '@/features/ops-reports/hooks/opsReportsKeys'
import type { OpsReportsListParams } from '@/features/ops-reports/types'

export function useOpsReportsQuery(params: OpsReportsListParams) {
  return useQuery({
    queryKey: opsReportsKeys.list(params),
    queryFn: () => opsReportService.list(params),
    placeholderData: keepPreviousData,
  })
}
