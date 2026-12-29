/**
 * Shared pagination helpers — API uses snake_case: page, per_page, total_records, total_pages.
 */

export interface ApiPaginationMeta {
  page: number;
  per_page: number;
  total_records: number;
  total_pages: number;
}

/**
 * Build API pagination metadata from page inputs.
 *
 * @param page
 * @param perPage
 * @param totalRecords
 * @returns snake_case pagination meta object
 */
export function buildPaginationMeta(
  page: number,
  perPage: number,
  totalRecords: number
): ApiPaginationMeta {
  const totalPages = perPage > 0 ? Math.ceil(totalRecords / perPage) : 0;
  return {
    page,
    per_page: perPage,
    total_records: totalRecords,
    total_pages: totalPages,
  };
}

/**
 * Resolve page size from `per_page` or legacy `limit` query params.
 *
 * @param perPage
 * @param limit
 * @param defaultPerPage
 * @returns positive page size
 */
export function resolvePerPage(
  perPage?: number | string,
  limit?: number | string,
  defaultPerPage = 10
): number {
  const raw = perPage ?? limit;
  if (raw === undefined || raw === null || raw === '') {
    return defaultPerPage;
  }
  const parsed = typeof raw === 'number' ? raw : parseInt(String(raw), 10);
  return !isNaN(parsed) && parsed > 0 ? parsed : defaultPerPage;
}

/**
 * Resolve the current page number from query input.
 *
 * @param page
 * @param defaultPage
 * @returns positive page number
 */
export function resolvePage(page?: number | string, defaultPage = 1): number {
  if (page === undefined || page === null || page === '') {
    return defaultPage;
  }
  const parsed = typeof page === 'number' ? page : parseInt(String(page), 10);
  return !isNaN(parsed) && parsed > 0 ? parsed : defaultPage;
}
