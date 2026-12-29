
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    imageLibrary: {
      findUnique: jest.fn(),
      findFirst: findFirstMock,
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

import imageLibraryRepository from '@repositories/image-library.repository';

describe('ImageLibraryRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated image-libraries', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await imageLibraryRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await imageLibraryRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });
  });


});
