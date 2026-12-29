import { useQuery } from '@tanstack/react-query'
import { Loader } from '@/components/shared/Loader'
import { DynamicFieldValue } from '@/forms/useDynamicColumns'
import type { DynamicFieldConfig } from '@/forms/dynamicFormTypes'
import { fetchFormSchema } from '@/services/formService'
import styles from './DynamicRecordDetails.module.css'

const NON_DATA_FIELD_TYPES = new Set<DynamicFieldConfig['type']>(['submit', 'reset', 'button', 'hidden'])

type DynamicRecordDetailsProps = {
  formId: string
  record: object
}

function hasStoredValue(field: DynamicFieldConfig, record: Record<string, unknown>) {
  const direct = record[field.name]
  if (direct !== undefined && direct !== null && direct !== '' && !(Array.isArray(direct) && direct.length === 0)) {
    return true
  }
  if (!field.name.endsWith('_id')) return false
  const plain = record[field.name.slice(0, -3)]
  return plain !== undefined && plain !== null && plain !== ''
}

export function DynamicRecordDetails({ formId, record }: DynamicRecordDetailsProps) {
  const schemaQuery = useQuery({
    queryKey: ['dynamic-form', formId, undefined],
    queryFn: () => fetchFormSchema(formId),
    enabled: Boolean(formId),
  })

  if (schemaQuery.isLoading) {
    return <Loader label="Loading details..." />
  }

  const fields = (schemaQuery.data?.fields ?? []).filter((field) => field.name && !NON_DATA_FIELD_TYPES.has(field.type))
  const values = record as Record<string, unknown>

  return (
    <dl className={styles.grid}>
      {fields.map((field) => (
        <div key={field.name} className={styles.field}>
          <dt className={styles.label}>{field.label}</dt>
          <dd className={styles.value}>
            {hasStoredValue(field, values) ? <DynamicFieldValue field={field} record={values} /> : '-'}
          </dd>
        </div>
      ))}
    </dl>
  )
}
