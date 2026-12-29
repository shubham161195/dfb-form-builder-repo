import type { Server } from 'http';
import path from 'path';

import { gracefulShutdown } from '@config/database';
import { exceptionLogger, logger, rejectionLogger } from '@config/logger';
import { gzipRotatedLogs } from '@application/utils/logArchive.util';
import { parseStackTrace } from '@application/utils/stackTrace.util';

let registered = false;
let httpServer: Server | undefined;

const logsDir = path.join(process.cwd(), 'logs');

const buildProcessErrorPayload = (err: unknown) => {
  const error = err instanceof Error ? err : new Error(String(err));
  const frame = parseStackTrace(error);
  return {
    message: error.message,
    name: error.name,
    stack: error.stack,
    file: frame?.filePath,
    line: frame?.line,
    column: frame?.column,
    function: frame?.functionName,
  };
};

/**
 * Register process-level event handlers once.
 * Fatals and signals route through gracefulShutdown (single teardown owner).
 */
export const registerProcessEvents = (server?: Server): void => {
  if (registered) {
    if (server) {
      httpServer = server;
    }
    return;
  }
  registered = true;
  httpServer = server;

  process.on('warning', (warning) => {
    logger.warn(
      {
        name: warning.name,
        message: warning.message,
        stack: warning.stack,
      },
      'Process warning'
    );
  });

  process.on('beforeExit', (code) => {
    logger.info({ code }, 'Process beforeExit');
    void gzipRotatedLogs(logsDir).catch(() => undefined);
  });

  process.on('exit', (code) => {
    logger.info({ code }, 'Process exit');
  });

  process.on('uncaughtException', (err) => {
    exceptionLogger.fatal(buildProcessErrorPayload(err), 'Uncaught Exception');
    void gracefulShutdown('uncaughtException', httpServer);
  });

  process.on('unhandledRejection', (reason) => {
    rejectionLogger.fatal(buildProcessErrorPayload(reason), 'Unhandled Rejection');
    void gracefulShutdown('unhandledRejection', httpServer);
  });

  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT', httpServer);
  });

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM', httpServer);
  });
};

/** Test-only: clear registration flag and remove listeners added by this module. */
export const __resetProcessEventsForTests = (): void => {
  registered = false;
  httpServer = undefined;
  process.removeAllListeners('warning');
  process.removeAllListeners('beforeExit');
  process.removeAllListeners('exit');
  process.removeAllListeners('uncaughtException');
  process.removeAllListeners('unhandledRejection');
  process.removeAllListeners('SIGINT');
  process.removeAllListeners('SIGTERM');
};
