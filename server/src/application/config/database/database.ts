import type { Server } from 'http';

import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';
import redisService from '@helpers/redis.helper';
import prismaQueryClient from '@application/databases/prisma/prisma.client';

import prisma, { connectPrisma, disconnectPrisma } from './prisma.connection';

/**
 * Prisma database lifecycle helpers.
 */

const DB_CONNECTION_RETRY_ATTEMPTS = 5;
const DB_CONNECTION_RETRY_DELAY = 5000;

export const testConnection = async (): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info({}, '✓ Database connection has been established successfully.');
  } catch (error) {
    logger.error({ error }, '✗ Unable to connect to the database');
    throw error;
  }
};

export const connectDatabase = async (attempt = 1): Promise<void> => {
  try {
    logger.info(
      {},
      `Attempting to connect to database (attempt ${attempt}/${DB_CONNECTION_RETRY_ATTEMPTS})...`
    );
    await connectPrisma();
    await testConnection();
    logger.info({}, '✓ Database connection established successfully');
  } catch (error) {
    logger.error(
      { error },
      `✗ Database connection failed (attempt ${attempt}/${DB_CONNECTION_RETRY_ATTEMPTS})`
    );

    if (attempt < DB_CONNECTION_RETRY_ATTEMPTS) {
      logger.info({}, `Retrying in ${DB_CONNECTION_RETRY_DELAY / 1000} seconds...`);
      await new Promise((resolve) => setTimeout(resolve, DB_CONNECTION_RETRY_DELAY));
      return connectDatabase(attempt + 1);
    }

    logger.error({ error }, '✗ Failed to connect to database after maximum retry attempts');
    throw new Error('Database connection failed');
  }
};

export const closeConnection = async (): Promise<void> => {
  try {
    await disconnectPrisma();
    logger.info({}, '✓ Database connection has been closed successfully.');
  } catch (error) {
    logger.error({ error }, '✗ Error closing database connection:');
    throw error;
  }
};

export const connectCassandraDatabase = async (): Promise<void> => {
  if (!cassandraService.isCassandraEnabled()) {
    return;
  }

  await cassandraService.connect();
};

/** Guard so overlapping signals (SIGINT + SIGTERM, or repeats) run shutdown once. */
let shuttingDown = false;

/** Hard cap on drain time; if exceeded we force-exit so the orchestrator need not SIGKILL. */
const SHUTDOWN_TIMEOUT_MS = Number(process.env.SHUTDOWN_TIMEOUT_MS) || 10000;

/** Close one backing service best-effort: log and continue even if it throws. */
const closeQuietly = async (name: string, close: () => Promise<unknown>): Promise<void> => {
  try {
    await close();
    logger.info({}, `✓ ${name} closed`);
  } catch (error) {
    logger.error({ error }, `✗ Error closing ${name}`);
  }
};

/**
 * Coordinated graceful shutdown — the single owner of process teardown.
 *
 * Order matters: stop accepting new connections and drain in-flight requests
 * first, THEN close backing services, so requests are never served against a
 * half-torn-down connection pool. A timeout forces exit if a close hangs.
 */
export const gracefulShutdown = async (signal: string, server?: Server): Promise<void> => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  logger.info({}, `${signal} received. Starting graceful shutdown...`);

  const forceExit = setTimeout(() => {
    logger.error({}, `Graceful shutdown exceeded ${SHUTDOWN_TIMEOUT_MS}ms — forcing exit`);
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  let exitCode = 0;
  try {
    // 1. Stop accepting new connections and let in-flight requests finish.
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      logger.info({}, '✓ HTTP server closed (no longer accepting connections)');
    }

    // 2. Close backing services (best-effort). Both Prisma clients are
    //    disconnected: the query client backs repositories, the connection
    //    client backs bootstrap/health checks.
    await closeQuietly('Prisma (query client)', () => prismaQueryClient.$disconnect());
    await closeQuietly('Prisma (connection client)', () => disconnectPrisma());
    await closeQuietly('SQLite document store', () => cassandraService.disconnect());
    await closeQuietly('Redis', () => redisService.disconnect());
  } catch (error) {
    logger.error({ error }, '✗ Error draining HTTP server during shutdown');
    exitCode = 1;
  } finally {
    clearTimeout(forceExit);
    logger.flush();
    process.exit(exitCode);
  }
};

/** @deprecated Use Prisma migrations (`npm run prisma:migrate`) instead. */
export const syncDatabase = async (_options?: {
  force?: boolean;
  alter?: boolean;
}): Promise<void> => {
  throw new Error('syncDatabase is not supported with Prisma. Use npm run prisma:migrate instead.');
};

export default prisma;
