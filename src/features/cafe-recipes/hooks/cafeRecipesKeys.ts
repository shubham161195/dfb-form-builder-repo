import type { CafeRecipesListParams } from '@/features/cafe-recipes/types'

export const cafeRecipesKeys = {
  all: ['cafeRecipes'] as const,
  lists: () => [...cafeRecipesKeys.all, 'list'] as const,
  list: (params: CafeRecipesListParams) => [...cafeRecipesKeys.lists(), params] as const,
  activeLists: () => [...cafeRecipesKeys.all, 'active-list'] as const,
  activeList: (params: CafeRecipesListParams) => [...cafeRecipesKeys.activeLists(), params] as const,
  details: () => [...cafeRecipesKeys.all, 'detail'] as const,
  detail: (id: string) => [...cafeRecipesKeys.details(), id] as const,
}
