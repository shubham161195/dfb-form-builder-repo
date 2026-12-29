import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRoutePermissionGuard } from '@/auth/hooks'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { PageHeader } from '@/components/shared/PageHeader'
import { ROUTES } from '@/constants/routes'
import { CafeRecipeStatusBadge } from '@/features/cafe-recipes/components/CafeRecipeStatusBadge'
import { useDeleteCafeRecipeMutation, useCafeRecipeQuery } from '@/features/cafe-recipes/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './CafeRecipeViewPage.module.css'

export default function CafeRecipeViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const cafeRecipeQuery = useCafeRecipeQuery(id)
  const deleteMutation = useDeleteCafeRecipeMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.cafeRecipes, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.cafeRecipes, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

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

  const cafeRecipe = cafeRecipeQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(cafeRecipe.id)
    navigate(ROUTES.cafeRecipes, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(cafeRecipe.recipe_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.cafeRecipeEdit(cafeRecipe.id))}>
                Edit
              </Button>
            ) : null}
            {canDelete ? (
              <Button variant="danger" onClick={() => setIsDeleteOpen(true)}>
                Delete
              </Button>
            ) : null}
          </>
        }
      />

      <Card>
        <DynamicRecordDetails formId="cafe-recipe-form" record={cafeRecipe} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <CafeRecipeStatusBadge status={cafeRecipe.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{cafeRecipe.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{cafeRecipe.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete cafe recipe"
        message={`Are you sure you want to delete ${cafeRecipe.recipe_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
