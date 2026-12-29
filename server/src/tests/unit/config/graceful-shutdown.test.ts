/**
 * Verifies the coordinated graceful-shutdown contract:
 *  - the HTTP server is drained (closed) BEFORE backing services disconnect
 *  - backing services close in order, then the process exits 0
 *  - the sequence is idempotent across overlapping signals
 */

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), flush: jest.fn() },
}));
jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: {
    disconnect: jest.fn().mockResolvedValue(undefined),
    isCassandraEnabled: () => true,
    connect: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('@helpers/redis.helper', () => ({
  __esModule: true,
  default: { disconnect: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('@application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: { $disconnect: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('@config/database/prisma.connection', () => ({
  __esModule: true,
  default: {},
  connectPrisma: jest.fn().mockResolvedValue(undefined),
  disconnectPrisma: jest.fn().mockResolvedValue(undefined),
}));

import { gracefulShutdown } from '@config/database/database';
import { disconnectPrisma } from '@config/database/prisma.connection';
import cassandraService from '@helpers/cassandra.helper';
import redisService from '@helpers/redis.helper';
import prismaQueryClient from '@application/databases/prisma/prisma.client';

describe('gracefulShutdown', () => {
  it('drains the server first, closes services in order, exits 0, and is idempotent', async () => {
    const order: string[] = [];
    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation(((code?: number) => {
        order.push(`exit:${code ?? 0}`);
        return undefined as never;
      }) as never);

    const server = {
      close: jest.fn((cb: (err?: Error) => void) => {
        order.push('server.close');
        cb();
      }),
    };

    (prismaQueryClient.$disconnect as jest.Mock).mockImplementation(async () => {
      order.push('prisma.query');
    });
    (disconnectPrisma as jest.Mock).mockImplementation(async () => {
      order.push('prisma.conn');
    });
    (cassandraService.disconnect as jest.Mock).mockImplementation(async () => {
      order.push('cassandra');
    });
    (redisService.disconnect as jest.Mock).mockImplementation(async () => {
      order.push('redis');
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await gracefulShutdown('SIGTERM', server as any);

    // Server drains BEFORE any backing service is torn down.
    expect(order).toEqual([
      'server.close',
      'prisma.query',
      'prisma.conn',
      'cassandra',
      'redis',
      'exit:0',
    ]);

    // A second (overlapping) signal is a no-op — nothing runs twice.
    const serverCloseCalls = server.close.mock.calls.length;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await gracefulShutdown('SIGINT', server as any);
    expect(server.close.mock.calls.length).toBe(serverCloseCalls);

    exitSpy.mockRestore();
  });
});
