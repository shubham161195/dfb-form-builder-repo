import { NextFunction, Request, Response } from 'express';

import { config } from '@/config';
import { logActivity, type ActivityLogLevel } from '@helpers/activity-log.helper';

const IGNORE_PATHS = new Set(['/health', '/health/migrations', '/favicon.ico', '/metrics']);
const MAX_PAYLOAD_CHARS = 4_000;

const SENSITIVE_KEYS = new Set([
  'password',
  'confirmPassword',
  'confirm_password',
  'token',
  'accessToken',
  'access_token',
  'refreshToken',
  'refresh_token',
  'authorization',
  'apiKey',
  'api_key',
  'secret',
  'x-api-key',
]);

function shouldIgnore(req: Request): boolean {
  const path = req.path || req.url?.split('?')[0] || '';
  if (IGNORE_PATHS.has(path)) {
    return true;
  }
  // Skip static swagger assets noise
  if (path.startsWith('/api-docs') && path !== '/api-docs' && path !== '/api-docs.json') {
    return true;
  }
  return false;
}

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return '[TruncatedDepth]';
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEYS.has(key) ? '***' : sanitizeValue(child, depth + 1);
    }
    return out;
  }
  return value;
}

function truncatePayload(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }
  try {
    const json = JSON.stringify(value);
    if (json.length <= MAX_PAYLOAD_CHARS) {
      return value;
    }
    return {
      _truncated: true,
      preview: `${json.slice(0, MAX_PAYLOAD_CHARS)}…`,
      originalLength: json.length,
    };
  } catch {
    return '[Unserializable]';
  }
}

function levelForStatus(statusCode: number): ActivityLogLevel {
  if (statusCode >= 500) {
    return 'error';
  }
  if (statusCode >= 400) {
    return 'warn';
  }
  return 'info';
}

function clientIp(req: Request): string | undefined {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0];
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string') {
    return realIp;
  }
  return req.socket?.remoteAddress;
}

/**
 * `res.locals` key set by `encryptCustomResponseBody` with the plaintext
 * response before encryption, so activity logs store readable payloads.
 */
export const HTTP_ACTIVITY_PLAIN_RESPONSE_KEY = 'httpActivityPlainResponse';

/**
 * Global HTTP request/response activity logger.
 * Dual-writes via `logActivity()` to pino files + Cassandra `activity_log_by_day`.
 * Gated by `config.logging.http.enabled` (`LOG_HTTP_ENABLED`).
 *
 * Request/query are snapshotted on `finish` (after route decrypt middleware).
 * Response body prefers plaintext from encrypt middleware when present.
 */
export function activityHttpLogger(req: Request, res: Response, next: NextFunction): void {
  if (!config.logging.http.enabled || shouldIgnore(req)) {
    next();
    return;
  }

  const startedAt = Date.now();
  const requestId = req.requestId;
  const method = req.method;
  const url = req.originalUrl || req.url;

  let responseBody: unknown;
  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    responseBody = body;
    return originalJson(body);
  }) as typeof res.json;

  const originalSend = res.send.bind(res);
  res.send = ((body: unknown) => {
    if (responseBody === undefined) {
      responseBody = body;
    }
    return originalSend(body);
  }) as typeof res.send;

  res.on('finish', () => {
    const statusCode = res.statusCode;
    const durationMs = Date.now() - startedAt;
    const plainFromEncrypt = res.locals?.[HTTP_ACTIVITY_PLAIN_RESPONSE_KEY];
    const bodyForLog = plainFromEncrypt !== undefined ? plainFromEncrypt : responseBody;

    void logActivity({
      action: 'HTTP_REQUEST',
      module: 'http',
      message: `${method} ${url}`,
      data: truncatePayload(
        sanitizeValue({
          requestId,
          method,
          url,
          path: req.path,
          query: req.query,
          params: req.params,
          ip: clientIp(req),
          userAgent: req.headers['user-agent'],
          body: req.body,
        })
      ) as Record<string, unknown>,
      level: 'info',
    });

    void logActivity({
      action: 'HTTP_RESPONSE',
      module: 'http',
      actorId: req.user?.userId ?? null,
      message: `${method} ${url} ${statusCode}`,
      data: truncatePayload(
        sanitizeValue({
          requestId,
          method,
          url,
          statusCode,
          durationMs,
          actorId: req.user?.userId ?? null,
          body: bodyForLog,
        })
      ) as Record<string, unknown>,
      level: levelForStatus(statusCode),
    });
  });

  next();
}