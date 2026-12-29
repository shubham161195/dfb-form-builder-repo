import { isMultiFileType, isMultiImageType, isMultiSelectType } from '@/forms/uploadFieldKinds'
import type { PublishedFormField, PublishedValidation } from './types'

export type ValidationIssue = { fieldId: string; message: string }
type Rule = { code: string; value?: unknown; message?: string; pattern?: string }

function getRules(field: PublishedFormField): Rule[] {
  const validations = field.validations
  if (Array.isArray(validations)) {
    return validations.map((validation: PublishedValidation) => typeof validation === 'string'
      ? { code: validation }
      : { code: validation.code ?? validation.type ?? '', value: validation.value, message: validation.message, pattern: validation.pattern })
  }
  if (validations && typeof validations === 'object') {
    return Object.entries(validations).map(([code, config]) => config && typeof config === 'object'
      ? { code, ...(config as Omit<Rule, 'code'>) }
      : { code, value: config })
  }
  return []
}

function ruleValue(rule: Rule, fallback: unknown = true) {
  return rule.value ?? fallback
}

function isEmpty(value: unknown) {
  return value === undefined
    || value === null
    || (typeof value === 'string' && value.trim() === '')
    || (typeof value === 'number' && Number.isNaN(value))
    || (Array.isArray(value) && value.length === 0)
}

export function validatePublishedForm(fields: PublishedFormField[], values: Record<string, unknown>): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  for (const field of fields) {
    const value = values[field.fieldId]
    const rules = getRules(field)
    const required = field.required === true || rules.some((rule) => rule.code === 'required' && Boolean(ruleValue(rule)))
    if (required && (isEmpty(value) || (typeof value === 'boolean' && !value))) {
      issues.push({ fieldId: field.fieldId, message: rules.find((rule) => rule.code === 'required')?.message || `${field.label} is required.` })
      continue
    }
    if (isEmpty(value)) continue
    if (isMultiSelectType(field.type) || isMultiImageType(field.type) || isMultiFileType(field.type)) continue

    for (const rule of rules) {
      const constraint = rule.value
      const text = String(value)
      const number = Number(value)
      let invalid = false
      switch (rule.code) {
        case 'minlength': invalid = constraint !== undefined && text.length < Number(constraint); break
        case 'maxlength': invalid = constraint !== undefined && text.length > Number(constraint); break
        case 'min': { const minimum = constraint ?? field.min; invalid = minimum !== undefined && (!Number.isFinite(number) || number < Number(minimum)); break }
        case 'max': { const maximum = constraint ?? field.max; invalid = maximum !== undefined && (!Number.isFinite(number) || number > Number(maximum)); break }
        case 'email': invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text); break
        case 'url':
          try { new URL(text) } catch { invalid = true }
          break
        case 'pattern':
          try { invalid = !new RegExp(rule.pattern ?? String(constraint ?? '')).test(text) } catch { invalid = true }
          break
        case 'integer':
          invalid = typeof value === 'boolean' || !Number.isInteger(Number(value))
          break
        case 'phone':
        case 'tel':
          invalid = typeof value !== 'string' || !/^[0-9]{10}$/.test(text)
          break
        case 'mobile':
          invalid = typeof value !== 'string' || !/^[6-9][0-9]{9}$/.test(text)
          break
        default: break
      }
      if (invalid) {
        issues.push({ fieldId: field.fieldId, message: rule.message || defaultMessage(rule.code, field.label, constraint) })
        break
      }
    }
  }
  return issues
}

function defaultMessage(code: string, label: string, value: unknown) {
  switch (code) {
    case 'minlength': return `${label} must contain at least ${String(value)} characters.`
    case 'maxlength': return `${label} must contain no more than ${String(value)} characters.`
    case 'min': return `${label} must be at least ${String(value)}.`
    case 'max': return `${label} must be no more than ${String(value)}.`
    case 'email': return `Enter a valid email address for ${label}.`
    case 'url': return `Enter a valid URL for ${label}.`
    case 'pattern': return `${label} has an invalid format.`
    case 'integer': return `${label} must be a whole number.`
    case 'phone':
    case 'tel': return `Enter a 10-digit phone number for ${label}.`
    case 'mobile': return `Enter a valid mobile number for ${label}.`
    default: return `${label} is invalid.`
  }
}