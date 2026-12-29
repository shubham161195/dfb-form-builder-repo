import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { ShiftRosterFormModal } from '@/features/shift-rosters/components/ShiftRosterFormModal'
import { useShiftRosterQuery } from '@/features/shift-rosters/hooks'

export default function ShiftRosterEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const shiftRosterQuery = useShiftRosterQuery(id)

  if (shiftRosterQuery.isLoading) {
    return <Loader fullHeight label="Loading shift roster..." />
  }

  if (shiftRosterQuery.isError || !shiftRosterQuery.data) {
    return (
      <ErrorState title="Shift Roster not found" description="This shift roster may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.shiftRosters)}>Back to Shift Rosters</Button>
      </ErrorState>
    )
  }

  return (
    <ShiftRosterFormModal
      open
      asPage
      shiftRoster={shiftRosterQuery.data}
      onClose={() => navigate(ROUTES.shiftRosters)}
    />
  )
}
