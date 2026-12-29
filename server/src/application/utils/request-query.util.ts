import { Request } from 'express';

const normalizeQueryValue = (value: unknown): string | string[] | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }

  return String(value);
};

/**
 * Replace req.query with a writable object.
 * Express 5 exposes req.query as a getter, so in-place mutations are ignored.
 */
export const replaceRequestQuery = (req: Request, query: Record<string, unknown>): void => {
  const normalized = Object.create(null) as Record<string, string | string[]>;

  for (const [key, value] of Object.entries(query)) {
    const normalizedValue = normalizeQueryValue(value);
    if (normalizedValue !== undefined) {
      normalized[key] = normalizedValue;
    }
  }

  Object.defineProperty(req, 'query', {
    value: normalized,
    writable: true,
    configurable: true,
    enumerable: true,
  });
};

export const mergeRequestQuery = (req: Request, query: Record<string, unknown>): void => {
  replaceRequestQuery(req, { ...req.query, ...query });
};
