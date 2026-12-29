import os from 'os';
import path from 'path';

import pino, { Level, LoggerOptions, StreamEntry, multistream } from 'pino';

import { config } from '@/config';
import { maskEmail } from '@application/utils/pii.util';
import { createRollingStream } from './streams';

const streams: StreamEntry[] = [];

/**
 * Console Logger
 */
if (config.logging.console.enabled) {
  streams.push({
    level: config.logging.level as Level,
    stream: pino.transport({
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
        singleLine: true,
      },
    }),
  });
}

/**
 * App log (maps from file.info)
 */
if (config.logging.file.info.enabled) {
  streams.push(createRollingStream('app.log', config.logging.level as Level));
}

/**
 * Access log
 */
if (config.logging.file.access?.enabled) {
  streams.push(createRollingStream('access.log', 'info'));
}

/**
 * Error log
 */
if (config.logging.file.error.enabled) {
  streams.push(createRollingStream('error.log', 'error'));
}

/**
 * Fatal log
 */
if (config.logging.file.fatal?.enabled) {
  streams.push(createRollingStream('fatal.log', 'fatal'));
}

/**
 * Fallback: if no streams configured (e.g. test), write to /dev/null equivalent
 */
if (streams.length === 0) {
  streams.push({
    level: 'silent' as Level,
    stream: pino.destination({ dest: path.join(os.tmpdir(), 'node-architecture-silent.log'), sync: false }),
  });
}

const loggerOptions: LoggerOptions = {
  level: config.logging.level as Level,

  base: {
    service: 'node-architecture',
    pid: process.pid,
    hostname: os.hostname(),
  },

  timestamp: pino.stdTimeFunctions.isoTime,

  formatters: {
    level(label) {
      return {
        level: label,
      };
    },
  },

  serializers: {
    err: pino.stdSerializers.err,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },

  redact: {
    paths: [
      'password',
      'confirmPassword',
      'otp',
      'pin',
      'accessToken',
      'refreshToken',
      'authorization',
      'headers.authorization',
      'cookie',
      'cookies',
      'headers.cookie',
      'apiKey',
      'secret',
      'secretKey',
      'x-api-key',
      'creditCard',
      'cardNumber',
      'cvv',
      'email',
      '*.email',
      '*.*.email',
      '*.password',
      '*.otp',
      '*.pin',
      '*.accessToken',
      '*.refreshToken',
      '*.cvv',
      '*.creditCard',
    ],
    censor: (value, pathSegments) => {
      const key = pathSegments[pathSegments.length - 1];
      return key === 'email' ? maskEmail(value) : '[Redacted]';
    },
  },
};

type LogPayload = Record<string, unknown>;

const pinoLogger = pino(loggerOptions, multistream(streams));

type AppLogFn = {
  (message: string, context?: unknown): void;
  (context: LogPayload, message?: string): void;
};

function normalizeLogArgs(
  first: string | LogPayload,
  second?: unknown
): [LogPayload, string | undefined] {
  if (typeof first === 'string') {
    if (
      second !== undefined &&
      typeof second === 'object' &&
      second !== null &&
      !Array.isArray(second)
    ) {
      return [second as LogPayload, first];
    }
    return [{}, first];
  }

  const msg = typeof second === 'string' ? second : undefined;
  return [first, msg];
}

function wrapLogMethod(
  loggerInstance: pino.Logger,
  level: 'info' | 'error' | 'warn' | 'debug' | 'fatal'
): AppLogFn {
  const log = (first: string | LogPayload, second?: unknown) => {
    const [obj, msg] = normalizeLogArgs(first, second);

    if (msg !== undefined) {
      loggerInstance[level](obj, msg);
      return;
    }

    if (Object.keys(obj).length > 0) {
      loggerInstance[level](obj);
      return;
    }

    if (typeof first === 'string') {
      loggerInstance[level](first);
    }
  };

  return log as AppLogFn;
}

function wrapLogger(loggerInstance: pino.Logger) {
  return {
    info: wrapLogMethod(loggerInstance, 'info'),
    error: wrapLogMethod(loggerInstance, 'error'),
    warn: wrapLogMethod(loggerInstance, 'warn'),
    debug: wrapLogMethod(loggerInstance, 'debug'),
    fatal: wrapLogMethod(loggerInstance, 'fatal'),
    child: (bindings: LogPayload) => wrapLogger(loggerInstance.child(bindings)),
    flush: () => loggerInstance.flush(),
  };
}

export const pinoLoggerInstance = pinoLogger;
export const logger = wrapLogger(pinoLogger);

/** Dedicated exception stream logger (uncaughtException). */
const exceptionStreams: StreamEntry[] = config.logging.exception.enabled
  ? [createRollingStream('exception.log', 'fatal')]
  : [];
const exceptionPino =
  exceptionStreams.length > 0
    ? pino({ ...loggerOptions, level: 'fatal' }, multistream(exceptionStreams))
    : pinoLogger;
export const exceptionLogger = wrapLogger(exceptionPino);

/** Dedicated rejection stream logger (unhandledRejection). */
const rejectionStreams: StreamEntry[] = config.logging.rejection.enabled
  ? [createRollingStream('rejection.log', 'fatal')]
  : [];
const rejectionPino =
  rejectionStreams.length > 0
    ? pino({ ...loggerOptions, level: 'fatal' }, multistream(rejectionStreams))
    : pinoLogger;
export const rejectionLogger = wrapLogger(rejectionPino);

/**
 * Morgan / access stream
 */
export const stream = {
  write(message: string) {
    logger.info({ type: 'access' }, message.trim());
  },
};

/**
 * Request Logger
 */
export const getLoggerWithRequestId = (requestId?: string) => {
  return requestId
    ? logger.child({
        requestId,
      })
    : logger;
};

// Process-level uncaughtException / unhandledRejection / SIGINT / SIGTERM are
// owned by `@config/process` + `gracefulShutdown` — intentionally absent here.
