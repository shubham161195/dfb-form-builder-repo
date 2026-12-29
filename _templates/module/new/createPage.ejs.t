---
to: "<%= hasPageForms ? `src/features/${folder}/pages/${singular}CreatePage.tsx` : '' %>"
---
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { <%= singular %>FormModal } from '@/features/<%= folder %>/components/<%= singular %>FormModal'

export default function <%= singular %>CreatePage() {
  const navigate = useNavigate()

  return (
    <<%= singular %>FormModal
      open
      asPage
      onClose={() => navigate(ROUTES.<%= pluralCamel %>)}
    />
  )
}
