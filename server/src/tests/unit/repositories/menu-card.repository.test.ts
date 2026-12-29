
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    menuCardMaster: {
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

import menuCardRepository from '@repositories/menu-card.repository';

describe('MenuCardMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated menu-cards', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await menuCardRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await menuCardRepository.findWithPagination(1, 10, {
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



  describe('nameExists', () => {
    it('should return true when menu-card name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(menuCardRepository.nameExists('Sample')).resolves.toBe(true);
    });
  });

});
