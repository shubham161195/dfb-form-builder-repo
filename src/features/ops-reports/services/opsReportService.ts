import { opsReportsApi } from '@/features/ops-reports/api/opsReportsApi'
import type { CreateOpsReportInput, UpdateOpsReportInput, OpsReportsListParams } from '@/features/ops-reports/types'

export const opsReportService = {
  list: (params: OpsReportsListParams) => opsReportsApi.list(params),
  activeList: (params: OpsReportsListParams) => opsReportsApi.activeList(params),
  getById: (id: string) => opsReportsApi.getById(id),
  create: (input: CreateOpsReportInput) => opsReportsApi.create(input),
  update: (input: UpdateOpsReportInput) => opsReportsApi.update(input),
  remove: (id: string) => opsReportsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => opsReportsApi.downloadImportTemplate(format),
  importFile: (file: File) => opsReportsApi.importFile(file),
  exportExcel: (params: OpsReportsListParams) => opsReportsApi.exportExcel(params),
}
