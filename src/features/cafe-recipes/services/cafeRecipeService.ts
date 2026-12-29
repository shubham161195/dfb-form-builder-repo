import { cafeRecipesApi } from '@/features/cafe-recipes/api/cafeRecipesApi'
import type { CreateCafeRecipeInput, UpdateCafeRecipeInput, CafeRecipesListParams } from '@/features/cafe-recipes/types'

export const cafeRecipeService = {
  list: (params: CafeRecipesListParams) => cafeRecipesApi.list(params),
  activeList: (params: CafeRecipesListParams) => cafeRecipesApi.activeList(params),
  getById: (id: string) => cafeRecipesApi.getById(id),
  create: (input: CreateCafeRecipeInput) => cafeRecipesApi.create(input),
  update: (input: UpdateCafeRecipeInput) => cafeRecipesApi.update(input),
  remove: (id: string) => cafeRecipesApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => cafeRecipesApi.downloadImportTemplate(format),
  importFile: (file: File) => cafeRecipesApi.importFile(file),
  exportExcel: (params: CafeRecipesListParams) => cafeRecipesApi.exportExcel(params),
}
