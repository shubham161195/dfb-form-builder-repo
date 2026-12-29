/**
 * Shared helpers for Zod validation schema tests
 */

import { ZodSchema } from 'zod';

export function expectValid<T>(schema: ZodSchema<T>, data: unknown): void {
  const result = schema.safeParse(data);
  expect(result.success).toBe(true);
}

export function expectInvalid(schema: ZodSchema, data: unknown): void {
  const result = schema.safeParse(data);
  expect(result.success).toBe(false);
}
