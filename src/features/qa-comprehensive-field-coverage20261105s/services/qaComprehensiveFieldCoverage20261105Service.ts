import { qaComprehensiveFieldCoverage20261105sApi } from '@/features/qa-comprehensive-field-coverage20261105s/api/qaComprehensiveFieldCoverage20261105sApi'
import type { CreateQaComprehensiveFieldCoverage20261105Input, UpdateQaComprehensiveFieldCoverage20261105Input, QaComprehensiveFieldCoverage20261105sListParams } from '@/features/qa-comprehensive-field-coverage20261105s/types'

export const qaComprehensiveFieldCoverage20261105Service = {
  list: (params: QaComprehensiveFieldCoverage20261105sListParams) => qaComprehensiveFieldCoverage20261105sApi.list(params),
  activeList: (params: QaComprehensiveFieldCoverage20261105sListParams) => qaComprehensiveFieldCoverage20261105sApi.activeList(params),
  getById: (id: string) => qaComprehensiveFieldCoverage20261105sApi.getById(id),
  create: (input: CreateQaComprehensiveFieldCoverage20261105Input) => qaComprehensiveFieldCoverage20261105sApi.create(input),
  update: (input: UpdateQaComprehensiveFieldCoverage20261105Input) => qaComprehensiveFieldCoverage20261105sApi.update(input),
  remove: (id: string) => qaComprehensiveFieldCoverage20261105sApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => qaComprehensiveFieldCoverage20261105sApi.downloadImportTemplate(format),
  importFile: (file: File) => qaComprehensiveFieldCoverage20261105sApi.importFile(file),
  exportExcel: (params: QaComprehensiveFieldCoverage20261105sListParams) => qaComprehensiveFieldCoverage20261105sApi.exportExcel(params),
}
