
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    districtMaster: {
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

import districtMasterRepository from '@repositories/district-master.repository';

describe('DistrictMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated districts', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await districtMasterRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(findManyMock.mock.calls[0][0].where).not.toHaveProperty('stateId');
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await districtMasterRepository.findWithPagination(1, 10, {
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

    it('should filter districts by state for cascading selects', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await districtMasterRepository.findActive(1, 100, { stateId: 7 });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ stateId: 7 }),
        })
      );
    });

    it('should include state relation when finding with pagination', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await districtMasterRepository.findWithPagination(1, 10);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { state: true },
        })
      );
    });
  });

  describe('findById', () => {
    it('should include state relation when finding by id', async () => {
      findFirstMock.mockResolvedValue({
        id: 1,
        districtName: 'Sample',
        stateId: 2,
        state: { id: 2, stateName: 'Maharashtra', stateCode: 'MH' },
      } as never);

      await districtMasterRepository.findById(1);

      expect(findFirstMock).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { state: true },
        })
      );
    });
  });

  describe('findByIdIncludingInactive', () => {
    it('should include state relation when finding by id including inactive', async () => {
      findFirstMock.mockResolvedValue({
        id: 1,
        districtName: 'Sample',
        stateId: 2,
        state: { id: 2, stateName: 'Maharashtra', stateCode: 'MH' },
      } as never);

      await districtMasterRepository.findByIdIncludingInactive(1);

      expect(findFirstMock).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { state: true },
        })
      );
    });
  });

  describe('findForExport', () => {
    it('should include state relation when exporting', async () => {
      findManyMock.mockResolvedValue([]);

      await districtMasterRepository.findForExport();

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { state: true },
        })
      );
    });
  });

});
