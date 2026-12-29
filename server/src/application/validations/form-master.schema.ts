
import { z } from 'zod';

/**
 * Schema for fetching a stored JSON form.
 *
 * The plain (decrypted) query must contain `formaction`, e.g.:
 *   { "formaction": "state-form" }  // or "state-form.json"
 *
 * Only safe slug characters are allowed so the value can never be used
 * to traverse outside the `forms/` storage prefix.
 */
export const getFormSchema = z.object({
  query: z.object({
    formaction: z
      .string({ error: 'formaction is required' })
      .trim()
      .min(1, 'formaction is required')
      .regex(/^[a-zA-Z0-9_-]+(\.json)?$/i, 'Invalid formaction'),
  }),
});
