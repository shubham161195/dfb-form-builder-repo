
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    StateStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/state-master.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),

    update: jest.fn(),
    softDelete: jest.fn(),

    codeExists: jest.fn(),


  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import stateMasterService from '@services/state-master.service';
import stateMasterRepository from '@repositories/state-master.repository';

const mockedRepo = stateMasterRepository as jest.Mocked<typeof stateMasterRepository>;

describe('StateMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a state', async () => {
      const record = { id: 1, state_name: 'Sample', state_code: 'S001', gst_state_code: 'S001' };
      mockedRepo.create.mockResolvedValue(record as never);

      const result = await stateMasterService.create({ state_name: 'Sample', state_code: 's001' }, 1);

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

      const result = await stateMasterService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, state_name: 'Sample', state_code: 'S001', gst_state_code: 'S001' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await stateMasterService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });


  describe('isCodeExists', () => {
    it('should return true when code exists', async () => {
      mockedRepo.codeExists.mockResolvedValue(true);
      await expect(stateMasterService.isCodeExists('S001')).resolves.toBe(true);
    });

    it('should return false when code does not exist', async () => {
      mockedRepo.codeExists.mockResolvedValue(false);
      await expect(stateMasterService.isCodeExists('S001')).resolves.toBe(false);
    });
  });


});
