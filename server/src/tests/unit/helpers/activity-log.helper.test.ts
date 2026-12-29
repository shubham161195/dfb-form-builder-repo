import { CassandraTables } from '@config/cassandra';
import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';

const mockTimeUuid = '11111111-1111-1111-1111-111111111111';

jest.mock('@helpers/time-uuid.helper', () => ({
  createTimeUuid: jest.fn(() => mockTimeUuid),
}));

jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: {
    isCassandraEnabled: jest.fn(),
    isReady: jest.fn(),
    execute: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

const mockedCassandra = cassandraService as jest.Mocked<typeof cassandraService>;

describe('activity-log.helper', () => {
  let logActivity: typeof import('@application/helpers/activity-log.helper').logActivity;

  beforeAll(async () => {
    ({ logActivity } = await import('@application/helpers/activity-log.helper'));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockedCassandra.isCassandraEnabled.mockReturnValue(false);
    mockedCassandra.isReady.mockReturnValue(false);
  });

  it('writes through existing logger info stream (no activity.log file)', async () => {
    await logActivity({
      action: 'USER_LOGIN',
      module: 'auth',
      actorId: 12,
      entityType: 'USER',
      entityId: 12,
      message: 'User logged in',
      data: { ip: '1.2.3.4' },
    });

    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        activity: true,
        eventId: '11111111-1111-1111-1111-111111111111',
        action: 'USER_LOGIN',
        module: 'auth',
        entityType: 'USER',
        entityId: 12,
        actorId: 12,
        data: { ip: '1.2.3.4' },
      }),
      'User logged in'
    );
    expect(mockedCassandra.execute).not.toHaveBeenCalled();
  });

  it('uses logger.warn / logger.error based on level', async () => {
    await logActivity({
      action: 'WARN_EVENT',
      message: 'Something looks wrong',
      level: 'warn',
    });
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'WARN_EVENT', activity: true }),
      'Something looks wrong'
    );

    await logActivity({
      action: 'ERROR_EVENT',
      message: 'Something failed',
      level: 'error',
    });
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ERROR_EVENT', activity: true }),
      'Something failed'
    );
  });

  it('inserts into Cassandra when enabled and ready', async () => {
    mockedCassandra.isCassandraEnabled.mockReturnValue(true);
    mockedCassandra.isReady.mockReturnValue(true);
    mockedCassandra.execute.mockResolvedValue({ rows: [], first: () => null } as never);

    await logActivity({
      action: 'BRANCH_UPDATE',
      message: 'Branch updated',
      data: { branchCode: 'HQ' },
      level: 'warn',
    });

    expect(mockedCassandra.execute).toHaveBeenCalledTimes(1);
    const [cql, params] = mockedCassandra.execute.mock.calls[0];
    expect(cql).toContain(CassandraTables.activityLogByDay);
    expect(params?.[0]).toBe(new Date().toISOString().split('T')[0]);
    expect(params?.[1]).toBe(mockTimeUuid);
    expect(params?.[2]).toBe('BRANCH_UPDATE');
    expect(params?.[7]).toBe('Branch updated');
    expect(params?.[8]).toBe(JSON.stringify({ branchCode: 'HQ' }));
    expect(params?.[9]).toBe('warn');
    expect(logger.warn).toHaveBeenCalled();
  });

  it('does not throw when Cassandra insert fails', async () => {
    mockedCassandra.isCassandraEnabled.mockReturnValue(true);
    mockedCassandra.isReady.mockReturnValue(true);
    mockedCassandra.execute.mockRejectedValue(new Error('cassandra down'));

    await expect(
      logActivity({
        action: 'TEST',
        message: 'Should not throw',
      })
    ).resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'TEST' }),
      'Failed to write activity log to SQLite'
    );
  });

  it('rejects invalid message / data', async () => {
    await expect(
      logActivity({
        action: 'TEST',
        message: '' as string,
      })
    ).rejects.toThrow('non-empty string message');

    await expect(
      logActivity({
        action: 'TEST',
        message: 'ok',
        data: ['not', 'an', 'object'] as unknown as Record<string, unknown>,
      })
    ).rejects.toThrow('plain object');
  });
});
