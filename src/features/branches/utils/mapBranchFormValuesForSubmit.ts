/**
 * HTML selects / text inputs always work with strings. Branch create/update expects integers
 * (and null for optional empty ids) and real numbers for lat/long — coerce at the module
 * boundary (same idea as MenuFormModal's parent_id/sort_order Number()).
 *
 * Edit path: API records often return numeric ids — stringify them for form `initialData` so
 * Zod (string selects) and <option value> matching work; coerce back to numbers on submit.
 */

const INTEGER_FIELDS = [
  'state_id',
  'district_id',
  'city_id',
  'parent_id',
  'ro_type_id',
  'ro_ownership_type_id',
  'menu_card_id',
] as const

const DECIMAL_FIELDS = ['lat', 'long'] as const

function toOptionalInteger(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  const n = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isFinite(n)) return null
  return Math.trunc(n)
}

function toOptionalDecimal(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  const n = typeof value === 'number' ? value : Number(String(value).trim())
  return Number.isFinite(n) ? n : null
}

/** Form/DOM representation — empty optional ids become "". */
function toFormString(value: unknown): string {
  if (value === undefined || value === null || value === '') return ''
  return String(value)
}

/** API record → dynamic form `initialData` (all select/number-ish fields as strings). */
export function mapBranchToFormValues(branch: Record<string, unknown>): Record<string, unknown> {
  const next = { ...branch }
  delete next.id

  for (const key of INTEGER_FIELDS) {
    if (key in next) {
      next[key] = toFormString(next[key])
    }
  }

  for (const key of DECIMAL_FIELDS) {
    if (key in next) {
      next[key] = toFormString(next[key])
    }
  }

  return next
}

/** Form values → POST/PUT /branches payload (ids as integers, lat/long as numbers). */
export function mapBranchFormValuesForSubmit(values: Record<string, unknown>): Record<string, unknown> {
  const next = { ...values }

  for (const key of INTEGER_FIELDS) {
    if (key in next) {
      next[key] = toOptionalInteger(next[key])
    }
  }

  for (const key of DECIMAL_FIELDS) {
    if (key in next) {
      next[key] = toOptionalDecimal(next[key])
    }
  }

  return next
}
