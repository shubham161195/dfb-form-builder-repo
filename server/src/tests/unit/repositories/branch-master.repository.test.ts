const findManyMock = jest.fn();
const countMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    branchMaster: {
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

import branchMasterRepository from '@repositories/branch-master.repository';

describe('BranchMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findListWithPagination', () => {
    it('should return paginated branches', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await branchMasterRepository.findListWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('applies accessibleIds filter when provided', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await branchMasterRepository.findListWithPagination(1, 10, {
        accessibleIds: [1, 2, 3],
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [1, 2, 3] },
          }),
        })
      );
    });

    it('forces no rows when accessibleIds is empty', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await branchMasterRepository.findListWithPagination(1, 10, {
        accessibleIds: [],
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { equals: -1 },
          }),
        })
      );
    });

    it('does not apply id filter when accessibleIds is undefined', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await branchMasterRepository.findListWithPagination(1, 10, {});

      const where = findManyMock.mock.calls[0][0].where;
      expect(where.id).toBeUndefined();
    });

    it('combines accessibleIds with location filters', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await branchMasterRepository.findListWithPagination(1, 10, {
        accessibleIds: [5],
        stateId: 10,
        districtId: 20,
        cityId: 30,
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [5] },
            stateId: 10,
            districtId: 20,
            cityId: 30,
          }),
        })
      );
    });
  });

  describe('findForExport', () => {
    it('applies accessibleIds filter', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findForExport({ accessibleIds: [7, 8] });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [7, 8] },
          }),
        })
      );
    });
  });

  describe('findChildren', () => {
    it('applies accessibleIds filter', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findChildren(1, true, [2, 3]);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            parentId: 1,
            id: { in: [2, 3] },
          }),
        })
      );
    });
  });

  describe('findRootBranches', () => {
    it('treats an accessible child of an inaccessible parent as a scoped root', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findRootBranches(true, [4]);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [4] },
            OR: [{ parentId: null }, { parentId: { notIn: [4] } }],
          }),
        })
      );
    });

    it('keeps the physical-root filter for unscoped reads', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findRootBranches(true);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ parentId: null }),
        })
      );
    });
  });

  describe('findAllForTree', () => {
    it('applies accessibleIds filter', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findAllForTree(true, [1, 2]);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [1, 2] },
          }),
        })
      );
    });
  });

  describe('findActive', () => {
    it('applies accessibleIds filter', async () => {
      findManyMock.mockResolvedValue([]);

      await branchMasterRepository.findActive(undefined, undefined, [9]);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [9] },
          }),
        })
      );
    });
  });
});
