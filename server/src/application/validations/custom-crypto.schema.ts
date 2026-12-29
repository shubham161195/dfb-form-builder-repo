import { z } from 'zod';

/**
 * The encrypt endpoints accept an arbitrary plain payload plus an optional
 * `slug`. The payload keys are open-ended (they become the encrypted body), so
 * the schema must `.passthrough()` to avoid stripping them, while still
 * requiring at least one payload field besides `slug`.
 */
const encryptPayloadBody = z
  .object({
    slug: z.string().min(1, 'slug must be a non-empty string').optional(),
  })
  .passthrough()
  .refine((body) => Object.keys(body).some((key) => key !== 'slug'), {
    message: 'At least one payload field (besides slug) is required',
  });

export const encryptRequestSchema = z.object({
  body: encryptPayloadBody,
});

export const encryptQuerySchema = z.object({
  body: encryptPayloadBody,
});

/**
 * The decrypt endpoints only consume `request_data`; anything else is ignored.
 */
const requestDataBody = z.object({
  request_data: z
    .string({ message: 'request_data is required' })
    .trim()
    .min(1, 'request_data cannot be empty'),
});

export const decryptRequestSchema = z.object({
  body: requestDataBody,
});

export const decryptQuerySchema = z.object({
  body: requestDataBody,
});
