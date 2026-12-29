import { useQuery } from '@tanstack/react-query'
import { opsReportService } from '@/features/ops-reports/services/opsReportService'
import { opsReportsKeys } from '@/features/ops-reports/hooks/opsReportsKeys'
import type { OpsReportsListParams } from '@/features/ops-reports/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs opsReports as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useOpsReportsActiveListQuery(params: OpsReportsListParams) {
  return useQuery({
    queryKey: opsReportsKeys.activeList(params),
    queryFn: () => opsReportService.activeList(params),
  })
}
