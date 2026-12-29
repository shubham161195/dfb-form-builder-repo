import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { CafeRecipeFormModal } from '@/features/cafe-recipes/components/CafeRecipeFormModal'
import { useCafeRecipeQuery } from '@/features/cafe-recipes/hooks'

export default function CafeRecipeEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const cafeRecipeQuery = useCafeRecipeQuery(id)

  if (cafeRecipeQuery.isLoading) {
    return <Loader fullHeight label="Loading cafe recipe..." />
  }

  if (cafeRecipeQuery.isError || !cafeRecipeQuery.data) {
    return (
      <ErrorState title="Cafe Recipe not found" description="This cafe recipe may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.cafeRecipes)}>Back to Cafe Recipes</Button>
      </ErrorState>
    )
  }

  return (
    <CafeRecipeFormModal
      open
      asPage
      cafeRecipe={cafeRecipeQuery.data}
      onClose={() => navigate(ROUTES.cafeRecipes)}
    />
  )
}
