import { demoFormTestingsApi } from '@/features/demo-form-testings/api/demoFormTestingsApi'
import type { CreateDemoFormTestingInput, UpdateDemoFormTestingInput, DemoFormTestingsListParams } from '@/features/demo-form-testings/types'

export const demoFormTestingService = {
  list: (params: DemoFormTestingsListParams) => demoFormTestingsApi.list(params),
  activeList: (params: DemoFormTestingsListParams) => demoFormTestingsApi.activeList(params),
  getById: (id: string) => demoFormTestingsApi.getById(id),
  create: (input: CreateDemoFormTestingInput) => demoFormTestingsApi.create(input),
  update: (input: UpdateDemoFormTestingInput) => demoFormTestingsApi.update(input),
  remove: (id: string) => demoFormTestingsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => demoFormTestingsApi.downloadImportTemplate(format),
  importFile: (file: File) => demoFormTestingsApi.importFile(file),
  exportExcel: (params: DemoFormTestingsListParams) => demoFormTestingsApi.exportExcel(params),
}
