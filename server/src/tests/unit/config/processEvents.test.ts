jest.mock('@config/database', () => ({
  gracefulShutdown: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    fatal: jest.fn(),
    flush: jest.fn(),
  },
  exceptionLogger: { fatal: jest.fn() },
  rejectionLogger: { fatal: jest.fn() },
}));

jest.mock('@application/utils/logArchive.util', () => ({
  gzipRotatedLogs: jest.fn().mockResolvedValue(0),
}));

import { registerProcessEvents, __resetProcessEventsForTests } from '@config/process';
import { gracefulShutdown } from '@config/database';

describe('registerProcessEvents', () => {
  afterEach(() => {
    __resetProcessEventsForTests();
    jest.clearAllMocks();
  });

  it('routes uncaughtException to gracefulShutdown', () => {
    registerProcessEvents(undefined);
    const listeners = process.listeners('uncaughtException');
    expect(listeners.length).toBeGreaterThan(0);
    const err = new Error('fatal');
    for (const l of listeners) {
      (l as (e: Error) => void)(err);
    }
    expect(gracefulShutdown).toHaveBeenCalledWith('uncaughtException', undefined);
  });

  it('is idempotent', () => {
    registerProcessEvents(undefined);
    const count = process.listeners('uncaughtException').length;
    registerProcessEvents(undefined);
    expect(process.listeners('uncaughtException').length).toBe(count);
  });
});
