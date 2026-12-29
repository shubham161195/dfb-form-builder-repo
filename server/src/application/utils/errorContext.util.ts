import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Request } from 'express';

import { AppError } from '@application/errors';
import { classifyError } from './errorClassifier.util';
import { sanitizeRequestBody } from './sanitize.util';
import { parseStackTrace } from './stackTrace.util';

export interface RequestContextExtras {
  statusCode?: number;
  responseTimeMs?: number;
}

let cachedAppVersion: string | undefined;

const getAppVersion = (): string => {
  if (cachedAppVersion !== undefined) {
    return cachedAppVersion;
  }
  try {
    const pkgPath = path.join(__dirname, '..', '..', '..', 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string };
    cachedAppVersion = pkg.version ?? 'unknown';
  } catch {
    cachedAppVersion = 'unknown';
  }
  return cachedAppVersion;
};

const resolveClientIp = (req: Request): string | undefined => {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0];
  }
  return req.ip;
};

export const buildRequestContext = (
  req: Request,
  extras?: RequestContextExtras
): Record<string, unknown> => ({
  requestId: req.requestId ?? 'unknown',
  method: req.method,
  url: req.originalUrl ?? req.url,
  path: req.path,
  route: req.route?.path,
  query: req.query,
  params: req.params,
  body: sanitizeRequestBody(req.body),
  userAgent: req.headers?.['user-agent'],
  ip: resolveClientIp(req),
  userId: (req as unknown as { user?: { id?: unknown } }).user?.id,
  statusCode: extras?.statusCode,
  responseTimeMs: extras?.responseTimeMs,
});

export const buildServerContext = (): Record<string, unknown> => ({
  timestamp: new Date().toISOString(),
  env: process.env.NODE_ENV,
  hostname: os.hostname(),
  pid: process.pid,
  workerId: process.env.NODE_APP_INSTANCE ?? process.env.pm_id,
  nodeVersion: process.version,
  appVersion: getAppVersion(),
  memory: process.memoryUsage(),
  cpu: process.cpuUsage(),
  uptime: process.uptime(),
});

export const buildErrorLogPayload = (
  err: AppError,
  req?: Request,
  extras?: RequestContextExtras
): Record<string, unknown> => {
  const classified = classifyError(err);
  const frame = parseStackTrace(classified.stack);
  const requestContext = req ? buildRequestContext(req, extras) : undefined;
  const serverContext = buildServerContext();

  return {
    message: classified.message,
    errorCode: classified.errorCode,
    statusCode: classified.statusCode,
    isOperational: classified.isOperational,
    file: frame?.filePath,
    line: frame?.line,
    column: frame?.column,
    function: frame?.functionName,
    method: requestContext?.method,
    url: requestContext?.url,
    user: requestContext?.userId,
    requestId: requestContext?.requestId,
    ip: requestContext?.ip,
    memory: serverContext.memory,
    stack: classified.stack,
    request: requestContext,
    server: serverContext,
  };
};
