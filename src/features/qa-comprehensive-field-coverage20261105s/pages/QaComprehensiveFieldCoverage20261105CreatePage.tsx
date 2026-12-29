import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { QaComprehensiveFieldCoverage20261105FormModal } from '@/features/qa-comprehensive-field-coverage20261105s/components/QaComprehensiveFieldCoverage20261105FormModal'

export default function QaComprehensiveFieldCoverage20261105CreatePage() {
  const navigate = useNavigate()

  return (
    <QaComprehensiveFieldCoverage20261105FormModal
      open
      asPage
      onClose={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105s)}
    />
  )
}
