
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    ShiftMasterStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/shift-master.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),

    update: jest.fn(),
    softDelete: jest.fn(),


    nameExists: jest.fn(),

  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import shiftMasterService from '@services/shift-master.service';
import shiftMasterRepository from '@repositories/shift-master.repository';

const mockedRepo = shiftMasterRepository as jest.Mocked<typeof shiftMasterRepository>;

describe('ShiftMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a shift_master', async () => {
      const record = { id: 1, name: 'Sample', star_time: 'Sample', end_time: 'Sample', branch_id: null };
      mockedRepo.create.mockResolvedValue(record as never);

      const result = await shiftMasterService.create({ name: 'Sample', star_time: 'Sample' }, 1);

      expect(mockedRepo.create).toHaveBeenCalled();
      expect(result).toEqual(record);
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await shiftMasterService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, name: 'Sample', star_time: 'Sample', end_time: 'Sample', branch_id: null };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await shiftMasterService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });



  describe('isNameExists', () => {
    it('should return true when name exists', async () => {
      mockedRepo.nameExists.mockResolvedValue(true);
      await expect(shiftMasterService.isNameExists('Sample')).resolves.toBe(true);
    });
  });

});
