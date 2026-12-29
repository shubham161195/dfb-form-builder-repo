import { hqUsersApi } from '@/features/hq-users/api/hqUsersApi'
import type { CreateHqUserInput, UpdateHqUserInput, HqUsersListParams } from '@/features/hq-users/types'

export const hqUserService = {
  list: (params: HqUsersListParams) => hqUsersApi.list(params),
  activeList: (params: HqUsersListParams) => hqUsersApi.activeList(params),
  getById: (id: string) => hqUsersApi.getById(id),
  create: (input: CreateHqUserInput) => hqUsersApi.create(input),
  update: (input: UpdateHqUserInput) => hqUsersApi.update(input),
  remove: (id: string) => hqUsersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => hqUsersApi.downloadImportTemplate(format),
  importFile: (file: File) => hqUsersApi.importFile(file),
  exportExcel: (params: HqUsersListParams) => hqUsersApi.exportExcel(params),
}
