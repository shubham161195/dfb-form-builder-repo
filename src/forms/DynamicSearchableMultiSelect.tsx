import { useEffect, useId, useRef, useState } from 'react'
import { MultiSelectChips } from '@/components/shared/MultiSelectChips'
import { useQuery } from '@tanstack/react-query'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useDebouncedValue } from '@/hooks'
import { useFormContext } from '@/forms/FormContext'
import { fetchFieldOptions } from '@/services/dynamicFieldOptionsService'
import type { DynamicFieldConfig, DynamicFieldOption } from '@/forms/dynamicFormTypes'
import styles from './DynamicSearchableSelect.module.css'

type DynamicSearchableMultiSelectProps = {
  field: DynamicFieldConfig
  fieldProps: UseFormRegisterReturn<string> & { id: string; className?: string; invalid?: boolean }
}

export function DynamicSearchableMultiSelect({ field, fieldProps }: DynamicSearchableMultiSelectProps) {
  const form = useFormContext()
  const source = field.optionsSource
  if (!source) {
    throw new Error(`DynamicSearchableMultiSelect rendered for field "${field.name}" without an optionsSource`)
  }

  const listboxId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [labels, setLabels] = useState<Record<string, string>>({})
  const debouncedQuery = useDebouncedValue(query, 300)
  const minSearchLength = source.minSearchLength ?? 2
  const searchReady = debouncedQuery.trim().length >= minSearchLength

  const dependsOnField = source.dependsOn ?? field.parentFieldId
  const dependsOnValue = dependsOnField ? form.watch(dependsOnField) : undefined
  const dependsOnDirty = dependsOnField ? Boolean(form.formState.dirtyFields[dependsOnField]) : false
  const isGated = Boolean(dependsOnField) && !dependsOnValue
  const watchedValue = form.watch(field.name)
  const selectedValues = Array.isArray(watchedValue) ? watchedValue.map(String) : []

  const optionsQuery = useQuery({
    queryKey: ['dynamic-field-options', source.url, dependsOnValue, debouncedQuery, 'multi'],
    queryFn: () => fetchFieldOptions(source, dependsOnValue, debouncedQuery),
    enabled: !isGated && open && searchReady,
  })
  const labelQuery = useQuery({
    queryKey: ['dynamic-field-option-labels', source.url, source.apiCurl, dependsOnValue, selectedValues.join('|')],
    queryFn: () => fetchFieldOptions(source, dependsOnValue),
    enabled: !isGated && selectedValues.length > 0,
  })
  const options = optionsQuery.data ?? []

  const previousDependsOnValue = useRef(dependsOnValue)
  useEffect(() => {
    if (previousDependsOnValue.current !== dependsOnValue) {
      previousDependsOnValue.current = dependsOnValue
      if (dependsOnDirty) {
        form.setValue(field.name, [])
        setQuery('')
      }
    }
  }, [dependsOnDirty, dependsOnValue, field.name, form])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  useEffect(() => {
    const found = [...options, ...(labelQuery.data ?? [])]
    if (found.length === 0) return
    setLabels((current) => {
      const next = { ...current }
      let changed = false
      for (const option of found) {
        if (selectedValues.includes(option.value) && next[option.value] !== option.label) {
          next[option.value] = option.label
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [options, labelQuery.data, selectedValues])

  function toggleOption(option: DynamicFieldOption) {
    setLabels((current) => ({ ...current, [option.value]: option.label }))
    const next = selectedValues.includes(option.value)
      ? selectedValues.filter((value) => value !== option.value)
      : [...selectedValues, option.value]
    form.setValue(field.name, next, { shouldValidate: true, shouldDirty: true })
    setQuery('')
  }

  function removeValue(value: string) {
    form.setValue(
      field.name,
      selectedValues.filter((item) => item !== value),
      { shouldValidate: true, shouldDirty: true },
    )
  }

  const { id, className, invalid } = fieldProps
  const placeholder = isGated
    ? `Select ${dependsOnField} first`
    : (field.placeholder ?? 'Type to search and add…')

  return (
    <div ref={rootRef} className={styles.root}>
      <MultiSelectChips
        options={options}
        {...fieldProps}
        value={selectedValues}
        disabled={isGated}
        placeholder={selectedValues.length ? `${selectedValues.length} selected` : placeholder}
        className={styles.srOnlyMulti}
      />
      {selectedValues.length > 0 ? (
        <div className={styles.chips} aria-label="Selected">
          {selectedValues.map((value) => {
            const label = labels[value] || (labelQuery.isFetched ? value : 'Loading…')
            return (
              <span key={value} className={styles.chip}>
                <span className={styles.chipLabel}>{label}</span>
                <button
                  type="button"
                  className={styles.chipRemove}
                  aria-label={`Remove ${label}`}
                  onClick={() => removeValue(value)}
                >
                  ×
                </button>
              </span>
            )
          })}
        </div>
      ) : null}
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        className={[styles.input, invalid ? styles.invalid : '', className].filter(Boolean).join(' ')}
        placeholder={placeholder}
        disabled={isGated}
        value={query}
        autoComplete="off"
        onFocus={() => {
          if (!isGated) setOpen(true)
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          if (!open) setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false)
            setQuery('')
          }
        }}
      />

      {open && !isGated ? (
        <ul id={listboxId} role="listbox" className={styles.listbox}>
          {optionsQuery.isFetching ? (
            <li className={styles.status} role="presentation">Loading…</li>
          ) : null}
          {!optionsQuery.isFetching && !searchReady ? (
            <li className={styles.status} role="presentation">
              {`Type at least ${minSearchLength} characters to search`}
            </li>
          ) : null}
          {!optionsQuery.isFetching && searchReady && options.length === 0 ? (
            <li className={styles.status} role="presentation">No matches</li>
          ) : null}
          {!optionsQuery.isFetching && searchReady
            ? options.map((option) => {
              const checked = selectedValues.includes(option.value)
              return (
                <li key={option.value} role="option" aria-selected={checked}>
                  <button
                    type="button"
                    className={[styles.option, checked ? styles.optionSelected : ''].filter(Boolean).join(' ')}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => toggleOption(option)}
                  >
                    {checked ? '✓ ' : ''}{option.label}
                  </button>
                </li>
              )
            })
            : null}
        </ul>
      ) : null}
    </div>
  )
}
