---
to: "<%= hasPageForms ? `src/features/${folder}/pages/${singular}EditPage.tsx` : '' %>"
---
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { <%= singular %>FormModal } from '@/features/<%= folder %>/components/<%= singular %>FormModal'
import { use<%= singular %>Query } from '@/features/<%= folder %>/hooks'

export default function <%= singular %>EditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const <%= singularCamel %>Query = use<%= singular %>Query(id)

  if (<%= singularCamel %>Query.isLoading) {
    return <Loader fullHeight label="Loading <%= singularLower %>..." />
  }

  if (<%= singularCamel %>Query.isError || !<%= singularCamel %>Query.data) {
    return (
      <ErrorState title="<%= singularHuman %> not found" description="This <%= singularLower %> may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.<%= pluralCamel %>)}>Back to <%= pluralHuman %></Button>
      </ErrorState>
    )
  }

  return (
    <<%= singular %>FormModal
      open
      asPage
      <%= singularCamel %>={<%= singularCamel %>Query.data}
      onClose={() => navigate(ROUTES.<%= pluralCamel %>)}
    />
  )
}
