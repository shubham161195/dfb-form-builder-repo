import type { Request } from 'express';

import { AppError, errorCodeFromStatus } from '@application/errors';

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  errorCode: string;
  message: string;
  requestId: string;
  timestamp: string;
  path: string;
  errors?: unknown;
}

const tryParseJson = (value: unknown): unknown => {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};

export const formatErrorResponse = (
  err: AppError,
  req: Pick<Request, 'path' | 'requestId'>,
  errors?: unknown
): ApiErrorResponse => {
  const resolvedErrors = errors !== undefined ? errors : tryParseJson(err.details);

  const response: ApiErrorResponse = {
    success: false,
    statusCode: err.statusCode,
    errorCode: err.errorCode ?? errorCodeFromStatus(err.statusCode),
    message: err.message,
    requestId: req.requestId ?? 'unknown',
    timestamp: new Date().toISOString(),
    path: req.path,
  };

  if (resolvedErrors !== undefined) {
    response.errors = resolvedErrors;
  }

  return response;
};
