import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { cafeRecipeService } from '@/features/cafe-recipes/services/cafeRecipeService'
import { cafeRecipesKeys } from '@/features/cafe-recipes/hooks/cafeRecipesKeys'
import type { CafeRecipesListParams } from '@/features/cafe-recipes/types'

export function useCafeRecipesQuery(params: CafeRecipesListParams) {
  return useQuery({
    queryKey: cafeRecipesKeys.list(params),
    queryFn: () => cafeRecipeService.list(params),
    placeholderData: keepPreviousData,
  })
}
