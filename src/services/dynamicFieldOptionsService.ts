import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { BaseService } from '@/services/baseService'
import { fetchFieldOptions as mockFetchFieldOptions, fetchRecordDetail as mockFetchRecordDetail } from '@/mocks/dynamicFormsApi'
import type { DynamicFieldOption, DynamicOptionsSource } from '@/forms/dynamicFormTypes'

// These are placeholder demo endpoints with no real backend yet (see dynamicFormsApi.ts's
// MOCK_COUNTRIES/MOCK_STATES_BY_COUNTRY/MOCK_CITIES_BY_STATE) — everything else is assumed to be
// a real, live endpoint (e.g. a Hygen-generated module's own `/{module}/active/list`) and goes
// straight to the real API. Add a URL here only when there's genuinely no backend for it yet.
// SKUs now have a real backend (src/features/skus), so '/skus/active/list' and the '/skus/'
// detail prefix are intentionally absent — the menu-card-form's sku-menu-card field hits it live.
const MOCK_ONLY_URLS = new Set(['/locations/countries', '/locations/states', '/locations/cities'])

// Same idea as MOCK_ONLY_URLS but for fetchRecordDetail's URLs, which embed a dynamic id segment
// (e.g. a SKU detail URL) so an exact-string Set can't match them — a prefix check instead.
const MOCK_ONLY_URL_PREFIXES: string[] = []

class DynamicFieldOptionsApi extends BaseService {
  fetchList(url: string, params?: Record<string, unknown>) {
    return this.get<unknown>(url, { params })
  }

  fetchOne(url: string) {
    return this.get<unknown>(url)
  }

  fetchRemote(source: DynamicOptionsSource, dependsOnValue?: unknown, searchQuery?: string) {
    const url = /^https?:\/\//i.test(source.url) ? source.url : undefined
    return this.post<unknown>(API_ENDPOINTS.formBuilderFieldOptionsLookup, {
      url,
      apiCurl: source.apiCurl,
      search: searchQuery,
      searchParam: source.searchParam ?? 'search',
      dependsOnValue,
      dependsOnParam: source.dependsOnParam ?? source.dependsOn,
      auth: source.auth,
    })
  }
}

const dynamicFieldOptionsApi = new DynamicFieldOptionsApi()

// Most `X/active/list` endpoints return the standard { data: [...] } envelope payload — but at
// least one observed real response nests it one level deeper as { payload: { data: [...] } }
// instead (no top-level `response_data`, so BaseService's usual unwrap doesn't touch it). Handle
// both rather than assuming one; a bare array is also accepted in case a future endpoint skips
// the wrapper entirely.
function extractListItems(result: unknown): unknown[] {
  if (Array.isArray(result)) {
    return result
  }

  const queue: unknown[] = []
  if (result && typeof result === 'object') {
    queue.push(result)
  }

  while (queue.length) {
    const current = queue.pop()
    if (Array.isArray(current)) {
      return current
    }
    if (!current || typeof current !== 'object') {
      continue
    }

    const record = current as Record<string, unknown>
    for (const key of ['data', 'payload', 'items', 'results', 'records']) {
      const value = record[key]
      if (value !== undefined && value !== null) {
        queue.push(value)
      }
    }
  }

  return []
}

function toOption(item: unknown, source: DynamicOptionsSource): DynamicFieldOption {
  if (item && typeof item === 'object') {
    const record = item as Record<string, unknown>
    const labelKey = source.labelKey ?? 'label'
    const valueKey = source.valueKey ?? 'value'
    const value = record[valueKey] ?? record.id ?? record.slug ?? ''
    const label =
      record[labelKey] ??
      record.name ??
      record.state_name ??
      record.district_name ??
      record.city_name ??
      record.label ??
      record.title ??
      value ??
      ''
    return { label: String(label), value: String(value) }
  }
  return { label: String(item), value: String(item) }
}

/**
 * Loads a select/multi-select field's options from an API instead of a static list. Real
 * endpoints (anything not in MOCK_ONLY_URLS) hit the actual backend through the same
 * BaseService plumbing every other API client uses (encryption, envelope unwrap, error
 * handling) — set `optionsSource.labelKey`/`valueKey` on the field when the endpoint's records
 * don't already come back as `{label, value}` (most won't; e.g. a State record has `id` and
 * `state_name`, not `value`/`label`).
 */
function isExternalOptionsSource(source: DynamicOptionsSource): boolean {
  return source.external === true || /^https?:\/\//i.test(source.url) || Boolean(source.apiCurl?.trim())
}

function substitutePathToken(url: string, value: unknown): { url: string; consumed: boolean } {
  if (!/\{(?:parent|value|dependsOn)\}/.test(url)) return { url, consumed: false }
  if (value === undefined || value === null || value === '') return { url, consumed: false }
  const encoded = encodeURIComponent(String(value))
  return { url: url.replace(/\{(?:parent|value|dependsOn)\}/g, encoded), consumed: true }
}

/** Absolute URLs that point at this app's API are called with the signed-in session. */
function ownApiPath(url: string): string | null {
  if (!/^https?:\/\//i.test(url)) return null
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') return null
    if (parsed.pathname !== '/api/v1' && !parsed.pathname.startsWith('/api/v1/')) return null
    const path = parsed.pathname.replace(/^\/api\/v1/, '') || '/'
    return `${path}${parsed.search}`
  } catch {
    return null
  }
}

function resolveOptionsRequest(source: DynamicOptionsSource, dependsOnValue?: unknown) {
  const ownPath = ownApiPath(source.url)
  const base = ownPath && !source.apiCurl?.trim()
    ? { ...source, url: ownPath.replace(/\/+$/, ''), external: false }
    : source
  const urlResult = substitutePathToken(base.url, dependsOnValue)
  const curlResult = base.apiCurl ? substitutePathToken(base.apiCurl, dependsOnValue) : { url: base.apiCurl, consumed: false }
  return {
    source: {
      ...base,
      url: urlResult.url,
      ...(base.apiCurl ? { apiCurl: curlResult.url } : {}),
    },
    dependsOnValue: urlResult.consumed || curlResult.consumed ? undefined : dependsOnValue,
  }
}

function filterOptions(options: DynamicFieldOption[], searchQuery?: string) {
  const needle = searchQuery?.trim().toLowerCase()
  if (!needle) return options
  return options.filter((option) =>
    option.label.toLowerCase().includes(needle) || option.value.toLowerCase().includes(needle))
}

export async function fetchFieldOptions(
  source: DynamicOptionsSource,
  dependsOnValue?: unknown,
  searchQuery?: string,
): Promise<DynamicFieldOption[]> {
  if (MOCK_ONLY_URLS.has(source.url)) {
    return mockFetchFieldOptions(source, dependsOnValue, searchQuery)
  }

  const resolved = resolveOptionsRequest(source, dependsOnValue)
  const requestSource = resolved.source
  const requestDependsOn = resolved.dependsOnValue

  if (isExternalOptionsSource(requestSource)) {
    const result = await dynamicFieldOptionsApi.fetchRemote(requestSource, requestDependsOn, searchQuery)
    return filterOptions(extractListItems(result).map((item) => toOption(item, requestSource)), searchQuery)
  }

  // Always pass a params object (even `{}`) so apiClient's encryptRequestConfig folds the
  // query into `?request_data=<encrypted token>`. Omitting params skips encryption entirely,
  // which breaks endpoints like GET /branches/active/list that require request_data.
  // ***** Start Form Builder Testing *****
  const params: Record<string, unknown> = {
    ...(requestSource.url.endsWith('/active/list') ? { page: 1, per_page: 500 } : {}),
    ...(requestSource.dependsOn && requestDependsOn !== undefined && requestDependsOn !== ''
      ? { [requestSource.dependsOnParam ?? requestSource.dependsOn]: requestDependsOn }
      : {}),
    ...(searchQuery ? { [requestSource.searchParam ?? 'search']: searchQuery } : {}),
  }
  // **** End Form Builder Testing ****

  // Always pass a params object, even empty — apiClient.ts's request encryption only runs when
  // `config.params !== undefined`, so an `undefined` here would silently skip the encrypted
  // `request_data` query param that this backend requires on every request, list endpoints
  // included (see 'request_data is required' on GET /skus/active/list with no query params).
  const result = await dynamicFieldOptionsApi.fetchList(requestSource.url, params)
  return filterOptions(extractListItems(result).map((item) => toOption(item, requestSource)), searchQuery)
}

export async function previewOptionKeys(source: Pick<DynamicOptionsSource, 'url' | 'external' | 'apiCurl'>): Promise<string[]> {
  const resolved = resolveOptionsRequest({ url: source.url, external: source.external, apiCurl: source.apiCurl })
  const requestSource = resolved.source
  const result = isExternalOptionsSource(requestSource)
    ? await dynamicFieldOptionsApi.fetchRemote(requestSource)
    : await dynamicFieldOptionsApi.fetchList(requestSource.url, {})
  const first = extractListItems(result).find((item) => item && typeof item === 'object' && !Array.isArray(item))
  return first ? Object.keys(first as Record<string, unknown>) : []
}

/**
 * Fetches a single record by a fully-resolved URL (e.g. a SKU's detail record, including its
 * variations, for forms/DynamicSkuMenuCard.tsx) — no options-list shaping, just the raw
 * decrypted/unwrapped payload.
 */
export async function fetchRecordDetail(url: string): Promise<unknown> {
  if (MOCK_ONLY_URL_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    return mockFetchRecordDetail(url)
  }

  return dynamicFieldOptionsApi.fetchOne(url)
}
