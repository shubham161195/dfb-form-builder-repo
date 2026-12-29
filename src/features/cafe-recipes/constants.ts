import type { CafeRecipeStatus } from '@/features/cafe-recipes/types'

export const CAFE_RECIPE_STATUS_OPTIONS: Array<{ value: CafeRecipeStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getCafeRecipeStatusLabel(value: CafeRecipeStatus) {
  return CAFE_RECIPE_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

