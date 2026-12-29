/** One row that failed validation during a bulk import. */
export interface ImportSummaryError {
  row: number
  message: string
}

/**
 * Response shape for every module's `POST /{module}/import` (bulk CSV/Excel upsert) — a valid
 * row is imported even if others in the same file fail, so the response always carries counts
 * plus the list of per-row failures rather than a single success/failure flag.
 */
export interface ImportSummary {
  total: number
  created: number
  updated: number
  pending: number
  failed: number
  errors: ImportSummaryError[]
}
