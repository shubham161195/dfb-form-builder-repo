import { shiftRostersApi } from '@/features/shift-rosters/api/shiftRostersApi'
import type { CreateShiftRosterInput, UpdateShiftRosterInput, ShiftRostersListParams } from '@/features/shift-rosters/types'

export const shiftRosterService = {
  list: (params: ShiftRostersListParams) => shiftRostersApi.list(params),
  activeList: (params: ShiftRostersListParams) => shiftRostersApi.activeList(params),
  getById: (id: string) => shiftRostersApi.getById(id),
  create: (input: CreateShiftRosterInput) => shiftRostersApi.create(input),
  update: (input: UpdateShiftRosterInput) => shiftRostersApi.update(input),
  remove: (id: string) => shiftRostersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => shiftRostersApi.downloadImportTemplate(format),
  importFile: (file: File) => shiftRostersApi.importFile(file),
  exportExcel: (params: ShiftRostersListParams) => shiftRostersApi.exportExcel(params),
}
