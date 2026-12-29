---
to: src/features/<%= folder %>/services/<%= singularCamel %>Service.ts
---
import { <%= pluralCamel %>Api } from '@/features/<%= folder %>/api/<%= pluralCamel %>Api'
import type { <%= hasAddEdit ? `Create${singular}Input, Update${singular}Input, ` : '' %><%= plural %>ListParams } from '@/features/<%= folder %>/types'

export const <%= singularCamel %>Service = {
  list: (params: <%= plural %>ListParams) => <%= pluralCamel %>Api.list(params),
  activeList: (params: <%= plural %>ListParams) => <%= pluralCamel %>Api.activeList(params),
<%_ if (hasAddEdit) { _%>
  getById: (id: string) => <%= pluralCamel %>Api.getById(id),
  create: (input: Create<%= singular %>Input) => <%= pluralCamel %>Api.create(input),
  update: (input: Update<%= singular %>Input) => <%= pluralCamel %>Api.update(input),
  remove: (id: string) => <%= pluralCamel %>Api.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => <%= pluralCamel %>Api.downloadImportTemplate(format),
  importFile: (file: File) => <%= pluralCamel %>Api.importFile(file),
<%_ } _%>
<%_ if (hasApprovals) { _%>
  approve: (requestId: number | string, comment?: string) => <%= pluralCamel %>Api.approve(requestId, comment),
  reject: (requestId: number | string, comment?: string) => <%= pluralCamel %>Api.reject(requestId, comment),
<%_ } _%>
  exportExcel: (params: <%= plural %>ListParams) => <%= pluralCamel %>Api.exportExcel(params),
}
