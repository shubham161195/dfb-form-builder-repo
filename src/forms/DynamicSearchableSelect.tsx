import { useEffect, useId, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { useDebouncedValue } from '@/hooks'
import { useFormContext } from '@/forms/FormContext'
import { fetchFieldOptions } from '@/services/dynamicFieldOptionsService'
import type { DynamicFieldConfig, DynamicFieldOption } from '@/forms/dynamicFormTypes'
import styles from './DynamicSearchableSelect.module.css'

type DynamicSearchableSelectProps = {
  field: DynamicFieldConfig
  fieldProps: UseFormRegisterReturn<string> & { id: string; className?: string; invalid?: boolean }
}

/**
 * Typeahead select backed by `field.optionsSource`. Typing re-fetches options (debounced) with
 * the query sent as `optionsSource.searchParam` (default `search`). Supports the same
 * `dependsOn` gating as `DynamicOptionsSelect`.
 */
export function DynamicSearchableSelect({ field, fieldProps }: DynamicSearchableSelectProps) {
  const form = useFormContext()
  const source = field.optionsSource
  if (!source) {
    throw new Error(`DynamicSearchableSelect rendered for field "${field.name}" without an optionsSource`)
  }

  const listboxId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const debouncedQuery = useDebouncedValue(query, 300)
  const minSearchLength = source.minSearchLength ?? 2
  const searchReady = debouncedQuery.trim().length >= minSearchLength

  const dependsOnField = source.dependsOn ?? field.parentFieldId
  const dependsOnValue = dependsOnField ? form.watch(dependsOnField) : undefined
  const dependsOnDirty = dependsOnField ? Boolean(form.formState.dirtyFields[dependsOnField]) : false
  const isGated = Boolean(dependsOnField) && !dependsOnValue
  const selectedValue = String(form.watch(field.name) ?? '')

  const optionsQuery = useQuery({
    queryKey: ['dynamic-field-options', source.url, dependsOnValue, debouncedQuery],
    queryFn: () => fetchFieldOptions(source, dependsOnValue, debouncedQuery),
    enabled: !isGated && open && (searchReady || Boolean(selectedValue)),
  })
  const labelQuery = useQuery({
    queryKey: ['dynamic-field-option-label', source.url, source.apiCurl, dependsOnValue, selectedValue],
    queryFn: () => fetchFieldOptions(source, dependsOnValue),
    enabled: !isGated && Boolean(selectedValue),
  })
  const options = optionsQuery.data ?? []

  const previousDependsOnValue = useRef(dependsOnValue)
  useEffect(() => {
    if (previousDependsOnValue.current !== dependsOnValue) {
      previousDependsOnValue.current = dependsOnValue
      // Keep the saved child when the parent is filled in from the record. Clear it only
      // after the user picks a different parent, so the child stays the one for that parent.
      if (dependsOnDirty) {
        form.setValue(field.name, '')
        setSelectedLabel('')
        setQuery('')
      }
    }
  }, [dependsOnDirty, dependsOnValue, field.name, form])

  useEffect(() => {
    if (!selectedValue) {
      setSelectedLabel('')
      return
    }

    const match = [...options, ...(labelQuery.data ?? [])].find((option) => option.value === selectedValue)
    if (match) {
      setSelectedLabel(match.label)
      return
    }
    if (labelQuery.isFetched && !labelQuery.isFetching) {
      setSelectedLabel((current) => (current && current !== selectedValue ? current : selectedValue))
    }
  }, [selectedValue, options, labelQuery.data, labelQuery.isFetched, labelQuery.isFetching])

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

  function selectOption(option: DynamicFieldOption) {
    form.setValue(field.name, option.value, { shouldValidate: true, shouldDirty: true })
    setSelectedLabel(option.label)
    setQuery('')
    setOpen(false)
  }

  function handleInputChange(value: string) {
    setQuery(value)
    if (!open) {
      setOpen(true)
    }
    // Clear the committed value once the user starts editing so a stale selection isn't kept.
    if (selectedValue) {
      form.setValue(field.name, '', { shouldDirty: true })
      setSelectedLabel('')
    }
  }

  const displayValue = open ? query : selectedLabel
  const placeholder = isGated
    ? `Select ${dependsOnField} first`
    : (field.placeholder ?? 'Type to search…')

  const { name, ref, id, className, invalid } = fieldProps

  return (
    <div ref={rootRef} className={styles.root}>
      <input type="hidden" name={name} ref={ref} value={selectedValue} readOnly />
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
        value={displayValue}
        autoComplete="off"
        onFocus={() => {
          if (!isGated) {
            setOpen(true)
          }
        }}
        onChange={(event) => handleInputChange(event.target.value)}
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
            <li className={styles.status} role="presentation">
              Loading…
            </li>
          ) : null}

          {!optionsQuery.isFetching && !searchReady && !selectedValue ? (
            <li className={styles.status} role="presentation">
              {`Type at least ${minSearchLength} characters to search`}
            </li>
          ) : null}

          {!optionsQuery.isFetching && searchReady && options.length === 0 ? (
            <li className={styles.status} role="presentation">
              {debouncedQuery ? 'No matches' : 'No options'}
            </li>
          ) : null}

          {!optionsQuery.isFetching
            ? options.map((option) => (
                <li key={option.value} role="option" aria-selected={option.value === selectedValue}>
                  <button type="button" className={styles.option} onMouseDown={(event) => event.preventDefault()} onClick={() => selectOption(option)}>
                    {option.label}
                  </button>
                </li>
              ))
            : null}
        </ul>
      ) : null}
    </div>
  )
}
