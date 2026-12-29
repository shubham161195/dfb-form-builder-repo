import type { FieldError, FieldErrorsImpl, FieldValues, Merge, Path, UseFormRegisterReturn } from 'react-hook-form'
import { useFormContext } from '@/forms/FormContext'
import styles from './FormField.module.css'

type RegisteredField = UseFormRegisterReturn<string> & {
  invalid: boolean
  id: string
  className?: string
}

type FormFieldProps<TFieldValues extends FieldValues = FieldValues> = {
  name: Path<TFieldValues>
  label?: string
  description?: string
  required?: boolean
  /** DOM id for the control; defaults to field `name`. */
  id?: string
  /** Extra class on the field wrapper. */
  className?: string
  /** Extra class forwarded to the control via the render-prop. */
  inputClassName?: string
  children: (field: RegisteredField) => React.ReactNode
}

/** Pulls a user-facing message from RHF errors, including nested array item errors (e.g. file fields). */
function resolveErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined

  const record = error as FieldError | Merge<FieldError, FieldErrorsImpl<Record<string, unknown>>>
  if ('message' in record && record.message) {
    return String(record.message)
  }

  if (Array.isArray(error)) {
    for (const item of error) {
      const nested = resolveErrorMessage(item)
      if (nested) return nested
    }
    return undefined
  }

  for (const value of Object.values(record)) {
    const nested = resolveErrorMessage(value)
    if (nested) return nested
  }

  return undefined
}

/**
 * Canonical field wrapper: renders label/description/error and wires the child control to
 * react-hook-form via `register` (uncontrolled — avoids a re-render per keystroke).
 */
export function FormField<TFieldValues extends FieldValues = FieldValues>({
  name,
  label,
  description,
  required = false,
  id,
  className,
  inputClassName,
  children,
}: FormFieldProps<TFieldValues>) {
  const form = useFormContext<TFieldValues>()
  const error = resolveErrorMessage(form.formState.errors[name])
  const fieldId = id ?? String(name)

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')} data-field-id={String(name)}>
      {label ? (
        <label htmlFor={fieldId} className={styles.label}>
          {label}
          {required ? <span className={styles.required}> *</span> : null}
        </label>
      ) : null}
      {description ? <p className={styles.description}>{description}</p> : null}
      {children({
        ...form.register(name),
        id: fieldId,
        invalid: Boolean(error),
        className: inputClassName,
      })}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
