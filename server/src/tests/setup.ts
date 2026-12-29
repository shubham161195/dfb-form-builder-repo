/**
 * Test Setup and Global Configuration
 */

process.env.NODE_ENV = 'testing';
process.env.NOENV = 'true';

process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars!!';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret-key-32chars!';

process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '5432';
process.env.DB_NAME = 'node_app';
process.env.DB_USERNAME = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_PASSWORD = 'postgres123';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://postgres:postgres123@localhost:5432/node_app';

process.env.REDIS_ENABLED = 'false';

jest.setTimeout(30000);

jest.spyOn(console, 'log').mockImplementation(() => undefined);
jest.spyOn(console, 'info').mockImplementation(() => undefined);
jest.spyOn(console, 'debug').mockImplementation(() => undefined);
jest.spyOn(console, 'warn').mockImplementation(() => undefined);
jest.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  const closePromises: Promise<unknown>[] = [];

  try {
    const prismaModulePath = Object.keys(require.cache).find((key) =>
      key.includes('prisma.client')
    );

    if (prismaModulePath) {
      const prismaModule = require.cache[prismaModulePath];
      const client = prismaModule?.exports?.default;

      if (client && typeof client.$disconnect === 'function') {
        closePromises.push(client.$disconnect().catch(() => undefined));
      }
    }
  } catch {
    // ignore
  }

  try {
    const redisModulePath = Object.keys(require.cache).find((key) => key.includes('redis.helper'));

    if (redisModulePath) {
      const redisModule = require.cache[redisModulePath];
      const redisService = redisModule?.exports?.default || redisModule?.exports;

      if (redisService && typeof redisService.disconnect === 'function') {
        closePromises.push(redisService.disconnect().catch(() => undefined));
      }
    }
  } catch {
    // ignore
  }

  try {
    const cassandraModulePath = Object.keys(require.cache).find((key) =>
      key.includes('cassandra.helper')
    );

    if (cassandraModulePath) {
      const cassandraModule = require.cache[cassandraModulePath];
      const cassandraService = cassandraModule?.exports?.default || cassandraModule?.exports;

      if (cassandraService && typeof cassandraService.disconnect === 'function') {
        closePromises.push(cassandraService.disconnect().catch(() => undefined));
      }
    }
  } catch {
    // ignore
  }

  await Promise.allSettled(closePromises);
  await new Promise((resolve) => setTimeout(resolve, 100));
});
