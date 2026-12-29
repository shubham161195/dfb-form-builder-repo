import { mergeRequestQuery } from '@application/utils/request-query.util';
import { Request, Response, NextFunction } from 'express';
import { ZodType, ZodError } from 'zod';

type ParsedRequest = {
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, unknown>;
};

/**
 * Validate and coerce `body`, `query`, and `params` against a Zod schema.
 *
 * @param schema
 * @returns Express middleware that applies parsed values or returns 400 on failure
 */
export const validateRequest = (schema: ZodType) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = (await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      })) as ParsedRequest;

      if (parsed.body !== undefined) {
        req.body = parsed.body;
      }

      if (parsed.query !== undefined) {
        mergeRequestQuery(req, parsed.query);
      }

      if (parsed.params !== undefined) {
        Object.assign(req.params, parsed.params);
      }

      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string[]> = {};
        for (const issue of error.issues) {
          const field = issue.path.slice(1).join('.') || 'body';
          if (!errors[field]) {
            errors[field] = [];
          }
          errors[field].push(issue.message);
        }
        return res.sendBadRequest('Validation failed.', errors);
      }

      return next(error);
    }
  };
};
