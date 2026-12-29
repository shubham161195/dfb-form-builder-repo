import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/shared/Card'
import { Spinner } from '@/components/shared/Spinner'
import { DynamicForm } from '@/forms/DynamicForm'
import type { DynamicFormSubmitHandler } from '@/forms/DynamicForm'
import { getFileFieldsWithFetch, getUploadedFileId, hydrateFileFieldsFromIds } from '@/forms/fileFieldIds'
import { fetchFormSchema } from '@/services/formService'
import styles from './DynamicForm.module.css'

type DynamicFormContainerProps = {
  formId: string
  entityId?: string
  initialData?: Record<string, unknown> | null
  children?: React.ReactNode
  onSubmit?: DynamicFormSubmitHandler
}

/** Stable key from file `idField` values so hydration re-runs only when those ids change. */
function buildFileIdHydrateKey(
  fields: Parameters<typeof getFileFieldsWithFetch>[0],
  initialData: Record<string, unknown>,
): string {
  return getFileFieldsWithFetch(fields)
    .map((field) => {
      const id = getUploadedFileId(initialData[field.idField!]) ?? getUploadedFileId(initialData[field.name])
      return `${field.name}:${id ?? ''}`
    })
    .join('|')
}

export function DynamicFormContainer({ formId, entityId, initialData, children, onSubmit }: DynamicFormContainerProps) {
  const schemaQuery = useQuery({
    queryKey: ['dynamic-form', formId, entityId],
    queryFn: () => fetchFormSchema(formId, entityId),
    enabled: Boolean(formId),
  })

  const fileIdKey = useMemo(() => {
    if (!schemaQuery.data || initialData == null) return null
    return buildFileIdHydrateKey(schemaQuery.data.fields, initialData)
  }, [schemaQuery.data, initialData])

  const needsFileHydration = Boolean(fileIdKey && fileIdKey.length > 0 && !fileIdKey.split('|').every((part) => part.endsWith(':')))

  // Schema-driven: file fields with `fetchUrl` + `idField` hydrate via GET `{fetchUrl}/{id}`
  // from the form JSON (e.g. mock sku-form → /image-libraries/1).
  const hydratedQuery = useQuery({
    queryKey: ['dynamic-form-hydrate', formId, entityId, fileIdKey],
    queryFn: () => hydrateFileFieldsFromIds(schemaQuery.data!.fields, initialData ?? {}),
    enabled: Boolean(schemaQuery.data) && initialData != null && needsFileHydration,
  })

  const waitingOnHydrate = needsFileHydration && (hydratedQuery.isLoading || hydratedQuery.isFetching)

  if (schemaQuery.isLoading || waitingOnHydrate) {
    return (
      <Card className={styles.form}>
        <div className={styles.actions}>
          <Spinner size="md" />
          <span>{schemaQuery.isLoading ? 'Loading form…' : 'Loading images…'}</span>
        </div>
      </Card>
    )
  }

  if (schemaQuery.isError || !schemaQuery.data) {
    return (
      <Card className={styles.form}>
        <p>Unable to load this form right now.</p>
        <p>{schemaQuery.error instanceof Error ? schemaQuery.error.message : 'Please try again.'}</p>
      </Card>
    )
  }

  const resolvedInitialData =
    initialData == null
      ? initialData
      : needsFileHydration && !hydratedQuery.isError && hydratedQuery.data
        ? hydratedQuery.data
        : initialData

  return (
    <DynamicForm schema={schemaQuery.data} initialData={resolvedInitialData} onSubmit={onSubmit}>
      {children}
    </DynamicForm>
  )
}
