
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    RoTypesStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/ro-types.repository', () => ({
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

import roTypesService from '@services/ro-types.service';
import roTypesRepository from '@repositories/ro-types.repository';

const mockedRepo = roTypesRepository as jest.Mocked<typeof roTypesRepository>;

describe('RoTypesService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a ro_types', async () => {
      const record = { id: 1, name: 'Sample' };
      mockedRepo.create.mockResolvedValue(record as never);

      const result = await roTypesService.create({ name: 'Sample' }, 1);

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

      const result = await roTypesService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, name: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await roTypesService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });



  describe('isNameExists', () => {
    it('should return true when name exists', async () => {
      mockedRepo.nameExists.mockResolvedValue(true);
      await expect(roTypesService.isNameExists('Sample')).resolves.toBe(true);
    });
  });

});
