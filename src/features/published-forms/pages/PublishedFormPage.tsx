import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { FormProvider, useForm, useFormContext, type Resolver } from 'react-hook-form'
import { useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { FileDropzone } from '@/components/shared/FileDropzone'
import { MultiSelectChips } from '@/components/shared/MultiSelectChips'
import { DynamicOptionsSelect } from '@/forms/DynamicOptionsSelect'
import { compactUploadedFiles } from '@/forms/fileFieldIds'
import type { DynamicFieldConfig, DynamicUploadedFile } from '@/forms/dynamicFormTypes'
import {
  FILE_UPLOAD_ACCEPT,
  FORM_UPLOADS_URL,
  IMAGE_LIBRARY_URL,
  IMAGE_UPLOAD_ACCEPT,
  isMultiFileType,
  isMultiImageType,
  isMultiSelectType,
} from '@/forms/uploadFieldKinds'
import { Spinner } from '@/components/shared/Spinner'
import { bindFormBehavior, formScopeClass, scopeFormCss } from '@/forms/formBehavior'
import { getPublishedForm, PublishedFormApiError, submitPublishedForm } from '../api/publishedFormsApi'
import type { PublishedForm, PublishedFormField, PublishedFormOption } from '../types'
import { validatePublishedForm } from '../validation'
import styles from './PublishedFormPage.module.css'

type FormValues = Record<string, unknown>

function formResolver(fields: PublishedFormField[]): Resolver<FormValues> {
  return async (values) => {
    const issues = validatePublishedForm(fields, values)
    if (issues.length === 0) return { values, errors: {} }
    const errors = Object.fromEntries(issues.map(({ fieldId, message }) => [fieldId, { type: 'validate', message }]))
    return { values: {}, errors }
  }
}

export default function PublishedFormPage() {
  const { formId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const versionParam = searchParams.get('version')
  const requestedVersion = versionParam && /^\d+$/.test(versionParam) ? Number(versionParam) : undefined
  const formQuery = useQuery({
    queryKey: ['published-form', formId, requestedVersion],
    queryFn: ({ signal }) => getPublishedForm(formId, requestedVersion, signal),
    enabled: Boolean(formId),
  })

  if (!formId) return <FormMessage title="Form not found" message="The form URL is missing its form ID." />
  if (formQuery.isLoading) return <main className={styles.shell}><Card className={styles.state}><Spinner size="md" /><p>Loading form…</p></Card></main>
  if (formQuery.isError) return <main className={styles.shell}><Card className={styles.state}><h1>Unable to load form</h1><p role="alert">{formQuery.error instanceof Error ? formQuery.error.message : 'Please try again.'}</p><Button variant="secondary" onClick={() => void formQuery.refetch()} loading={formQuery.isFetching}>Try again</Button></Card></main>
  if (!formQuery.data || !Array.isArray(formQuery.data.fields)) return <FormMessage title="Form unavailable" message="The form service returned an empty or invalid form configuration." />
  if (formQuery.data.status !== 'published') return <FormMessage title="Form unavailable" message="This form is not published." />
  if (formQuery.data.fields.length === 0) return <FormMessage title="Form is empty" message="This published form does not contain any fields." />

  return <RuntimeForm key={`${formId}:${formQuery.data.version}`} formId={formId} form={formQuery.data} />
}

function RuntimeForm({ formId, form }: { formId: string; form: PublishedForm }) {
  const [serverMessage, setServerMessage] = useState('')
  const methods = useForm<FormValues>({
    resolver: formResolver(form.fields),
    defaultValues: Object.fromEntries(form.fields.map((field) => [field.fieldId, defaultRuntimeValue(field)])),
  })
  const { register, handleSubmit, setError, clearErrors, formState: { errors } } = methods
  const submission = useMutation({ mutationFn: (values: FormValues) => submitPublishedForm(formId, { data: values }) })
  const scopeId = form.formId || formId
  const scopeClass = formScopeClass(scopeId)
  const scopedCss = useMemo(() => scopeFormCss(form.customCss ?? '', scopeClass), [form.customCss, scopeClass])
  const formRef = useRef<HTMLFormElement>(null)
  const behaviorKey = JSON.stringify(form.fields.map((field) => ({ fieldId: field.fieldId, events: field.events ?? [] })))
  useEffect(() => {
    const root = formRef.current
    if (!root) return undefined
    return bindFormBehavior(root, form.fields.map((field) => ({ fieldId: field.fieldId, events: field.events ?? [] })))
  }, [behaviorKey, form.fields])

  async function onSubmit(values: FormValues) {
    setServerMessage('')
    clearErrors()
    try {
      await submission.mutateAsync(compactRuntimeValues(form.fields, values))
    } catch (error) {
      if (error instanceof PublishedFormApiError) {
        for (const [fieldId, message] of Object.entries(error.fieldErrors)) {
          setError(fieldId, { type: 'server', message })
        }
        setServerMessage(error.message)
      } else {
        setServerMessage(error instanceof Error ? error.message : 'Unable to submit the form. Please try again.')
      }
    }
  }

  function clearFieldError(fieldId: string) {
    clearErrors(fieldId)
    setServerMessage('')
  }

  if (submission.isSuccess) {
    return <main className={styles.shell}><Card className={styles.success} role="status"><span className={styles.successMark} aria-hidden="true">✓</span><h1>Submission received</h1><p>Your response for {form.name} has been submitted successfully.</p></Card></main>
  }

  return (
    <FormProvider {...methods}>
      <main className={styles.shell}>
        <Card className={styles.formCard}>
          <header className={styles.header}><p className={styles.eyebrow}>Version {form.version}</p><h1>{form.name}</h1></header>
          <form ref={formRef} className={[styles.fields, scopeClass].filter(Boolean).join(' ')} data-df-form={scopeId} noValidate onSubmit={handleSubmit(onSubmit)}>
            {scopedCss ? <style data-df-style={scopeId}>{scopedCss}</style> : null}
            {form.fields.map((field) => <RuntimeField key={field.fieldId} field={field} register={register} error={errors[field.fieldId]?.message} onChange={() => clearFieldError(field.fieldId)} />)}
            {serverMessage ? <p className={styles.formError} role="alert">{serverMessage}</p> : null}
            <Button type="submit" loading={submission.isPending}>Submit response</Button>
          </form>
        </Card>
      </main>
    </FormProvider>
  )
}

function defaultRuntimeValue(field: PublishedFormField) {
  if (field.type === 'checkbox') return false
  if (isMultiSelectType(field.type) || isMultiImageType(field.type) || isMultiFileType(field.type)) return []
  return field.defaultValue ?? ''
}

function compactRuntimeValues(fields: PublishedFormField[], values: FormValues): FormValues {
  const next = { ...values }
  for (const field of fields) {
    if (!isMultiImageType(field.type) && !isMultiFileType(field.type)) continue
    const compact = compactUploadedFiles(next[field.fieldId])
    if (compact) next[field.fieldId] = compact
  }
  return next
}

function RuntimeField({ field, register, error, onChange }: { field: PublishedFormField; register: ReturnType<typeof useForm<FormValues>>['register']; error?: unknown; onChange: () => void }) {
  if (isMultiSelectType(field.type)) {
    return <MultiSelectRuntime field={field} error={error} onChange={onChange} />
  }
  if (isMultiImageType(field.type) || isMultiFileType(field.type)) {
    return <UploadRuntime field={field} error={error} onChange={onChange} />
  }

  const errorMessage = typeof error === 'string' ? error : undefined
  const errorId = `${field.fieldId}-error`
  const registration = register(field.fieldId, { setValueAs: (value: unknown) => field.type === 'number' ? value === '' ? undefined : Number(value) : value })
  const fieldProps = {
    id: field.fieldId,
    className: [styles.control, field.className].filter(Boolean).join(' '),
    placeholder: field.placeholder,
    'aria-invalid': Boolean(errorMessage) || undefined,
    'aria-required': field.required || undefined,
    'aria-describedby': errorMessage ? errorId : undefined,
    ...registration,
    onChange: (event: Parameters<typeof registration.onChange>[0]) => {
      const result = registration.onChange(event)
      onChange()
      return result
    },
  }
  const options = (field.options ?? []).map(normalizeOption)
  const inputType = ['email', 'url', 'number', 'date', 'time', 'password'].includes(field.type) ? field.type : 'text'
  const isSelect = field.type === 'select' || field.type === 'cascading_select' || field.type === 'cascading-select'
  const dynamicField = field.optionsApiUrl && isSelect
    ? toDynamicField(field)
    : undefined

  return (
    <div className={styles.field} data-field-id={field.fieldId}>
      {field.type === 'checkbox' ? <label className={styles.checkboxLabel} htmlFor={field.fieldId}><input type="checkbox" id={field.fieldId} {...registration} onChange={(event) => { void registration.onChange(event); onChange() }} aria-invalid={Boolean(errorMessage) || undefined} aria-required={field.required || undefined} aria-describedby={errorMessage ? errorId : undefined} /><span>{field.label}{field.required ? ' *' : ''}</span></label> : <label className={styles.label} htmlFor={field.fieldId}>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</label>}
      {field.type === 'textarea' ? <textarea {...fieldProps} rows={4} />
        : dynamicField ? <DynamicOptionsSelect field={dynamicField} fieldProps={fieldProps} />
          : isSelect ? <select {...fieldProps}><option value="">{field.placeholder || 'Select an option'}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          : field.type === 'radio' ? <div className={styles.radioList}>{options.map((option) => <label key={option.value}><input type="radio" value={option.value} {...register(field.fieldId)} onChange={(event) => { void register(field.fieldId).onChange(event); onChange() }} />{option.label}</label>)}</div>
            : field.type !== 'checkbox' ? <input type={inputType} min={field.min} max={field.max} {...fieldProps} /> : null}
      {errorMessage ? <span className={styles.fieldError} id={errorId} role="alert">{errorMessage}</span> : null}
    </div>
  )
}

function MultiSelectRuntime({ field, error, onChange }: { field: PublishedFormField; error?: unknown; onChange: () => void }) {
  const form = useFormContext<FormValues>()
  const errorMessage = typeof error === 'string' ? error : undefined
  const errorId = `${field.fieldId}-error`
  const options = (field.options ?? []).map(normalizeOption)
  const current = form.watch(field.fieldId)
  const selected = Array.isArray(current) ? current.map(String) : []
  const dynamicField = field.optionsApiUrl ? toDynamicField(field, 'multi-select') : undefined

  return (
    <div className={styles.field} data-field-id={field.fieldId}>
      <label className={styles.label} htmlFor={field.fieldId}>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</label>
      {dynamicField ? (
        <DynamicOptionsSelect
          field={dynamicField}
          multiple
          fieldProps={{
            id: field.fieldId,
            name: field.fieldId,
            onBlur: async () => undefined,
            onChange: async (event) => {
              const selectedOptions = event.target.selectedOptions as HTMLCollectionOf<HTMLOptionElement>
              const next = Array.from(selectedOptions, (option) => option.value)
              form.setValue(field.fieldId, next, { shouldDirty: true, shouldValidate: true })
              onChange()
            },
            ref: () => undefined,
          }}
        />
      ) : (
        <MultiSelectChips
          id={field.fieldId}
          name={field.fieldId}
          options={options}
          placeholder={field.placeholder || 'Select…'}
          value={selected}
          onChange={(event) => {
            const next = Array.from(event.target.selectedOptions).map((option) => option.value)
            form.setValue(field.fieldId, next, { shouldDirty: true, shouldValidate: true })
            onChange()
          }}
        />
      )}
      {errorMessage ? <span className={styles.fieldError} id={errorId} role="alert">{errorMessage}</span> : null}
    </div>
  )
}

function UploadRuntime({ field, error, onChange }: { field: PublishedFormField; error?: unknown; onChange: () => void }) {
  const form = useFormContext<FormValues>()
  const errorMessage = typeof error === 'string' ? error : undefined
  const errorId = `${field.fieldId}-error`
  const current = form.watch(field.fieldId)
  const images = isMultiImageType(field.type)

  return (
    <div className={styles.field} data-field-id={field.fieldId}>
      <label className={styles.label} htmlFor={field.fieldId}>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</label>
      <FileDropzone
        id={field.fieldId}
        name={field.fieldId}
        placeholder={field.placeholder}
        accept={images ? IMAGE_UPLOAD_ACCEPT : FILE_UPLOAD_ACCEPT}
        uploadUrl={images ? IMAGE_LIBRARY_URL : FORM_UPLOADS_URL}
        value={Array.isArray(current) ? current as DynamicUploadedFile[] : []}
        onChange={(files) => {
          form.setValue(field.fieldId, files, { shouldDirty: true, shouldValidate: true })
          onChange()
        }}
      />
      {errorMessage ? <span className={styles.fieldError} id={errorId} role="alert">{errorMessage}</span> : null}
    </div>
  )
}

function toDynamicField(field: PublishedFormField, type: DynamicFieldConfig['type'] = 'cascading_select'): DynamicFieldConfig {
  const url = field.optionsApiUrl!
  const normalizedUrl = url.toLowerCase()
  const labelKey = field.optionsLabelKey?.trim()
    || (normalizedUrl.includes('/states/')
      ? 'state_name'
      : normalizedUrl.includes('/districts/')
        ? 'district_name'
        : normalizedUrl.includes('/cities/')
          ? 'name'
          : 'label')
  const valueKey = field.optionsValueKey?.trim() || 'id'

  return {
    name: field.fieldId,
    label: field.label,
    type,
    parentFieldId: field.parentFieldId,
    optionsSource: {
      url,
      dependsOn: field.parentFieldId,
      ...(url.includes('{parent}') ? {} : { dependsOnParam: field.parentFieldId }),
      labelKey,
      valueKey,
      ...(field.optionsApiExternal || /^https?:\/\//i.test(url) ? { external: true } : {}),
      ...(field.optionsApiCurl?.trim() ? { apiCurl: field.optionsApiCurl.trim() } : {}),
    },
  }
}

function normalizeOption(option: PublishedFormOption) {
  if (typeof option === 'string') return { label: option, value: option }
  return { label: option.label, value: String(option.value) }
}

function FormMessage({ title, message }: { title: string; message: string }) {
  return <main className={styles.shell}><Card className={styles.state}><h1>{title}</h1><p role="alert">{message}</p></Card></main>
}