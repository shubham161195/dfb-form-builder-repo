import { PrismaClient, Prisma } from '@prisma/client';
import { logger } from '@config/logger';

/**
 * Prisma ORM Connection Helper
 * Provides a reusable Prisma Client instance and lifecycle helpers.
 */

declare global {
  // eslint-disable-next-line no-var
  var prismaClient: PrismaClient | undefined;
}

/** True after a successful connect; cleared on disconnect / Prisma errors. */
let prismaReady = false;

/** Health-check / connectivity probes — not useful as DEBUG query spam. */
const isTrivialProbeQuery = (query: string): boolean => {
  const normalized = query.replace(/\s+/g, ' ').trim().toLowerCase();
  return normalized === 'select 1' || normalized === 'select 1;';
};

const getPrismaClient = (): PrismaClient => {
  const globalWithPrisma = global as typeof globalThis & {
    prismaClient?: PrismaClient;
  };

  if (!globalWithPrisma.prismaClient) {
    globalWithPrisma.prismaClient = new PrismaClient({
      log:
        process.env.DB_LOGGING === 'true'
          ? [
              { emit: 'event', level: 'query' },
              { emit: 'event', level: 'info' },
              { emit: 'event', level: 'warn' },
              { emit: 'event', level: 'error' },
            ]
          : [
              { emit: 'event', level: 'warn' },
              { emit: 'event', level: 'error' },
            ],
    });

    const client = globalWithPrisma.prismaClient as PrismaClient & {
      $on(event: 'error', callback: (event: Prisma.LogEvent) => void): void;
      $on(event: 'warn', callback: (event: Prisma.LogEvent) => void): void;
      $on(event: 'info', callback: (event: Prisma.LogEvent) => void): void;
      $on(event: 'query', callback: (event: Prisma.QueryEvent) => void): void;
    };

    client.$on('error', (event: Prisma.LogEvent) => {
      prismaReady = false;
      logger.error(
        {
          message: event.message,
          target: event.target,
        },
        'Prisma error event'
      );
    });

    client.$on('warn', (event: Prisma.LogEvent) => {
      logger.warn(
        {
          message: event.message,
          target: event.target,
        },
        'Prisma warning event'
      );
    });

    if (process.env.DB_LOGGING === 'true') {
      client.$on('query', (event: Prisma.QueryEvent) => {
        if (isTrivialProbeQuery(event.query)) {
          return;
        }

        logger.debug(
          {
            query: event.query,
            duration: event.duration,
            target: event.target,
          },
          'Prisma query event'
        );
      });

      client.$on('info', (event: Prisma.LogEvent) => {
        logger.info(
          {
            message: event.message,
            target: event.target,
          },
          'Prisma info event'
        );
      });
    }
  }

  return globalWithPrisma.prismaClient;
};

const prisma = getPrismaClient();

/** Whether Prisma finished connecting and has not reported a disconnect/error since. */
export const isPrismaReady = (): boolean => prismaReady;

export const connectPrisma = async (): Promise<void> => {
  try {
    await prisma.$connect();
    // One-time readiness probe at boot; /health will not re-ping after this.
    await prisma.$queryRaw`SELECT 1`;
    prismaReady = true;
    logger.info('Prisma ORM connected successfully');
  } catch (error) {
    prismaReady = false;
    logger.error({ error }, 'Failed to connect Prisma ORM');
    throw error;
  }
};

export const disconnectPrisma = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    prismaReady = false;
    logger.info('Prisma ORM disconnected successfully');
  } catch (error) {
    prismaReady = false;
    logger.error({ error }, 'Failed to disconnect Prisma ORM');
    throw error;
  }
};

export default prisma;
