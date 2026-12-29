import { StatusBadge } from '@/components/shared/StatusBadge'
import type { CafeRecipeStatus } from '@/features/cafe-recipes/types'

const TONE_BY_STATUS: Record<CafeRecipeStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<CafeRecipeStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function CafeRecipeStatusBadge({ status }: { status: CafeRecipeStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
