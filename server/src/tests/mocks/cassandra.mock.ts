/**
 * Cassandra mock for unit tests
 */
export const mockCassandraService = {
  connect: jest.fn().mockResolvedValue(undefined),
  disconnect: jest.fn().mockResolvedValue(undefined),
  isCassandraEnabled: jest.fn().mockReturnValue(false),
  isReady: jest.fn().mockReturnValue(false),
  execute: jest.fn().mockResolvedValue({ rows: [], first: () => null }),
  batch: jest.fn().mockResolvedValue(undefined),
};

jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: mockCassandraService,
}));

export default mockCassandraService;
