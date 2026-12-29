import { useQuery } from '@tanstack/react-query'
import { cafeRecipeService } from '@/features/cafe-recipes/services/cafeRecipeService'
import { cafeRecipesKeys } from '@/features/cafe-recipes/hooks/cafeRecipesKeys'
import type { CafeRecipesListParams } from '@/features/cafe-recipes/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs cafeRecipes as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useCafeRecipesActiveListQuery(params: CafeRecipesListParams) {
  return useQuery({
    queryKey: cafeRecipesKeys.activeList(params),
    queryFn: () => cafeRecipeService.activeList(params),
  })
}
