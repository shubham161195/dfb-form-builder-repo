import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { CafeRecipeFormModal } from '@/features/cafe-recipes/components/CafeRecipeFormModal'

export default function CafeRecipeCreatePage() {
  const navigate = useNavigate()

  return (
    <CafeRecipeFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.cafeRecipes)}
    />
  )
}
