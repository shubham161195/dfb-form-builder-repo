import { PrismaClient, Prisma } from '@prisma/client';
import { logger } from '@config/logger';
import {
  auditCreateTimestamps,
  auditUpdateTimestamp,
  unixTimestamp,
} from '@application/helpers/date.helper';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

type PrismaClientWithEvents = PrismaClient & {
  $on(event: 'error', callback: (event: Prisma.LogEvent) => void): void;
  $on(event: 'warn', callback: (event: Prisma.LogEvent) => void): void;
  $on(event: 'info', callback: (event: Prisma.LogEvent) => void): void;
  $on(event: 'query', callback: (event: Prisma.QueryEvent) => void): void;
};

const modelsWithUnixTimestamps = new Set(
  Prisma.dmmf.datamodel.models
    .filter(
      (model) =>
        model.fields.some((field) => field.name === 'createdAt' && field.type === 'Int') &&
        model.fields.some((field) => field.name === 'updatedAt' && field.type === 'Int')
    )
    .map((model) => model.name)
);

function injectCreateTimestamps(data: Record<string, unknown>): void {
  const stamps = auditCreateTimestamps();
  if (data.createdAt === undefined) {
    data.createdAt = stamps.createdAt;
  }
  if (data.updatedAt === undefined) {
    data.updatedAt = stamps.updatedAt;
  }
}

function injectUpdateTimestamp(data: Record<string, unknown>): void {
  const stamps = auditUpdateTimestamp();
  if (data.updatedAt === undefined) {
    data.updatedAt = stamps.updatedAt;
  }
}

function applyUnixTimestamps(params: {
  model?: string;
  action: string;
  args?: {
    data?: unknown;
    create?: unknown;
    update?: unknown;
  };
}): void {
  if (!params.model || !modelsWithUnixTimestamps.has(params.model)) {
    return;
  }

  if (params.action === 'create' && params.args?.data && typeof params.args.data === 'object') {
    injectCreateTimestamps(params.args.data as Record<string, unknown>);
    return;
  }

  if (params.action === 'createMany' && params.args?.data) {
    const now = unixTimestamp();
    if (Array.isArray(params.args.data)) {
      for (const row of params.args.data) {
        if (row && typeof row === 'object') {
          const record = row as Record<string, unknown>;
          if (record.createdAt === undefined) {
            record.createdAt = now;
          }
          if (record.updatedAt === undefined) {
            record.updatedAt = now;
          }
        }
      }
    } else if (typeof params.args.data === 'object') {
      injectCreateTimestamps(params.args.data as Record<string, unknown>);
    }
    return;
  }

  if (
    (params.action === 'update' || params.action === 'updateMany') &&
    params.args?.data &&
    typeof params.args.data === 'object'
  ) {
    injectUpdateTimestamp(params.args.data as Record<string, unknown>);
    return;
  }

  if (params.action === 'upsert') {
    if (params.args?.create && typeof params.args.create === 'object') {
      injectCreateTimestamps(params.args.create as Record<string, unknown>);
    }
    if (params.args?.update && typeof params.args.update === 'object') {
      injectUpdateTimestamp(params.args.update as Record<string, unknown>);
    }
  }
}

const getPrismaClient = (): PrismaClient => {
  const globalWithPrisma = global as typeof globalThis & {
    prisma?: PrismaClient;
  };

  if (!globalWithPrisma.prisma) {
    const baseClient = new PrismaClient({
      log:
        process.env.NODE_ENV === 'production'
          ? [
              { emit: 'event', level: 'error' },
              { emit: 'event', level: 'warn' },
              { emit: 'event', level: 'info' },
            ]
          : process.env.DB_LOGGING === 'true'
            ? [
                { emit: 'event', level: 'query' },
                { emit: 'event', level: 'error' },
                { emit: 'event', level: 'warn' },
              ]
            : [{ emit: 'event', level: 'error' }],
    });

    const client = baseClient.$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }) {
            applyUnixTimestamps({ model, action: operation, args });
            return query(args);
          },
        },
      },
    }) as unknown as PrismaClient;

    globalWithPrisma.prisma = client;

    const eventClient = baseClient as PrismaClientWithEvents;

    eventClient.$on('error', (e: Prisma.LogEvent) => {
      logger.error({
        msg: 'Database error',
        error: e.message,
        target: e.target,
      });
    });

    eventClient.$on('warn', (e: Prisma.LogEvent) => {
      logger.warn({
        msg: 'Database warning',
        message: e.message,
        target: e.target,
      });
    });

    if (process.env.DB_LOGGING === 'true') {
      eventClient.$on('info', (e: Prisma.LogEvent) => {
        logger.info({
          msg: 'Database info',
          message: e.message,
          target: e.target,
        });
      });

      eventClient.$on('query', (e: Prisma.QueryEvent) => {
        const normalized = e.query.replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized === 'select 1' || normalized === 'select 1;') {
          return;
        }

        logger.debug({
          msg: 'Database query',
          query: e.query,
          duration: e.duration,
        });
      });
    }
  }

  return globalWithPrisma.prisma;
};

const prisma = getPrismaClient();

// Disconnection is handled centrally by gracefulShutdown() in config/database,
// which calls prisma.$disconnect() in the correct order relative to draining
// the HTTP server. A local signal handler here would race that sequence.

export default prisma;
