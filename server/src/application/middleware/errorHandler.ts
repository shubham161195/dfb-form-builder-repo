import { logger } from '@config/logger';
import { Request, Response, NextFunction } from 'express';

import { NotFoundException } from '@application/errors';
import { buildErrorLogPayload } from '@application/utils/errorContext.util';
import { classifyError } from '@application/utils/errorClassifier.util';
import { formatErrorResponse } from '@application/utils/errorResponse.util';

/**
 * Global error handling middleware — classifies, logs with stack location,
 * and returns the standard API error envelope.
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const classified = classifyError(err);
  const payload = buildErrorLogPayload(classified, req, { statusCode: classified.statusCode });

  if (classified.statusCode >= 500) {
    logger.error(payload, classified.message);
  } else {
    logger.warn(payload, classified.message);
  }

  const body = formatErrorResponse(classified, req);
  res.status(classified.statusCode).json(body);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, res: Response, _next: NextFunction): void => {
  const err = new NotFoundException('Resource not found');
  res.status(404).json(formatErrorResponse(err, req));
};
