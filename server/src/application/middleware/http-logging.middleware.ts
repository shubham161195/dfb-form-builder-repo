import { NextFunction, Request, Response } from 'express';

import { config } from '@/config';

import { activityHttpLogger } from './activity-http-logger.middleware';
import { httpLogger } from './logger';

/**
 * Single global HTTP logging entry point.
 * Composes pino-http access logs (`httpLogger`) then activity dual-write
 * (`activityHttpLogger`). Gated by `config.logging.http.enabled` (`LOG_HTTP_ENABLED`).
 */
export function httpLoggingMiddleware(req: Request, res: Response, next: NextFunction): void {
   httpLogger(req, res, (err?: unknown) => {
    if (err) {
      next(err);
      return;
    }
    activityHttpLogger(req, res, next);
  });
}
