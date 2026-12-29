const findManyMock = jest.fn();
const countMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    fileMetadata: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: findManyMock,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: countMock,
    },
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import fileMetadataRepository from '@repositories/file-metadata.repository';

describe('FileMetadataRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated file records', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await fileMetadataRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });
});
