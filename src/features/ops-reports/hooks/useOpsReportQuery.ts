import { useQuery } from '@tanstack/react-query'
import { opsReportService } from '@/features/ops-reports/services/opsReportService'
import { opsReportsKeys } from '@/features/ops-reports/hooks/opsReportsKeys'

export function useOpsReportQuery(id: string | undefined) {
  return useQuery({
    queryKey: opsReportsKeys.detail(id ?? ''),
    queryFn: () => opsReportService.getById(id as string),
    enabled: Boolean(id),
  })
}
