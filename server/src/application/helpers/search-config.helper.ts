/**
 * Shared loader for module list-search field configs under uploads/search/*.json.
 * Reads on each call (no in-memory cache) so JSON edits apply immediately.
 */

import { Readable } from 'stream';

import { logger } from '@config/logger';
import { getStorageProvider } from '@config/storage';
import { getErrorMessage } from '@interfaces/common.interface';

export type BuildSearchOrFromJsonOptions = {
  /** Storage key, e.g. `search/user-search.json` */
  configKey: string;
  /** Used when file is missing, invalid, or has no allowlisted fields */
  fallbackFields: readonly string[];
  /** Prisma-safe string column names permitted in OR contains clauses */
  allowlist: readonly string[];
  /** Free-text search term for Prisma `contains` */
  search: string;
};

/**
 * Load searchable columns from JSON and build Prisma `OR` contains clauses.
 * Config shape: `{ "module": "...", "searchFields": ["fieldA", "fieldB"] }`
 */
export async function buildSearchOrFromJson<T extends Record<string, unknown>>(
  options: BuildSearchOrFromJsonOptions
): Promise<T[]> {
  const searchFields = await loadSearchFields(options);
  return searchFields.map((field) => ({
    [field]: { contains: options.search, mode: 'insensitive' },
  })) as T[];
}

async function loadSearchFields(
  options: Omit<BuildSearchOrFromJsonOptions, 'search'>
): Promise<string[]> {
  const { configKey, fallbackFields, allowlist } = options;
  const allowlistSet = new Set(allowlist);
  const storage = getStorageProvider();

  try {
    const exists = await storage.exists(configKey);
    if (!exists) {
      logger.warn({ key: configKey }, 'Search config missing; using fallback fields');
      return [...fallbackFields];
    }

    const { body } = await storage.download(configKey);
    const raw = Buffer.isBuffer(body)
      ? body.toString('utf-8')
      : await streamToString(body as Readable);
    const parsed = JSON.parse(raw) as { searchFields?: unknown };
    const allowed = normalizeSearchFields(parsed.searchFields, allowlistSet);

    if (allowed.length === 0) {
      logger.warn({ key: configKey }, 'Search config has no valid fields; using fallback');
      return [...fallbackFields];
    }

    return allowed;
  } catch (error: unknown) {
    logger.warn(
      { error: getErrorMessage(error), key: configKey },
      'Failed to read search config; using fallback fields'
    );
    return [...fallbackFields];
  }
}

function normalizeSearchFields(searchFields: unknown, allowlist: Set<string>): string[] {
  if (!Array.isArray(searchFields)) {
    return [];
  }

  const result: string[] = [];
  for (const entry of searchFields) {
    if (typeof entry !== 'string') continue;
    const field = entry.trim();
    if (!allowlist.has(field)) continue;
    if (!result.includes(field)) {
      result.push(field);
    }
  }
  return result;
}

async function streamToString(stream: Readable): Promise<string> {
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
  });
}
