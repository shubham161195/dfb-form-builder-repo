import { useQuery } from '@tanstack/react-query'
import { cafeRecipeService } from '@/features/cafe-recipes/services/cafeRecipeService'
import { cafeRecipesKeys } from '@/features/cafe-recipes/hooks/cafeRecipesKeys'

export function useCafeRecipeQuery(id: string | undefined) {
  return useQuery({
    queryKey: cafeRecipesKeys.detail(id ?? ''),
    queryFn: () => cafeRecipeService.getById(id as string),
    enabled: Boolean(id),
  })
}
