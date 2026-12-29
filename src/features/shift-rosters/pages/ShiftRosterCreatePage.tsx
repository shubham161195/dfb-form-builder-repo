import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { ShiftRosterFormModal } from '@/features/shift-rosters/components/ShiftRosterFormModal'

export default function ShiftRosterCreatePage() {
  const navigate = useNavigate()

  return (
    <ShiftRosterFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.shiftRosters)}
    />
  )
}
