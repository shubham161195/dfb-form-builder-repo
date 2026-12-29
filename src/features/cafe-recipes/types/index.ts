import type { SortDirection } from '@/types'

export type CafeRecipeStatus = 'active' | 'inactive'

export interface CafeRecipe {
  id: string
  recipe_name: string
  status: CafeRecipeStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see CafeRecipeFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateCafeRecipeInput = Record<string, unknown>

export type UpdateCafeRecipeInput = Record<string, unknown> & { id: string }

export type CafeRecipesSortField = 'recipe_name' | 'status' | 'created_at'

export interface CafeRecipesListParams {
  page: number
  pageSize: number
  search?: string
  status?: CafeRecipeStatus
  sortBy?: CafeRecipesSortField
  sortDirection?: SortDirection
}

export interface CafeRecipesListResult {
  data: CafeRecipe[]
  total: number
}
