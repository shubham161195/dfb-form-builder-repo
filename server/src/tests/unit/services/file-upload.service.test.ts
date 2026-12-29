import fileUploadService from '@services/file-upload.service';
import fileMetadataRepository from '@repositories/file-metadata.repository';

jest.mock('@repositories/file-metadata.repository');
jest.mock('@config/storage/StorageFactory', () => ({
  StorageFactory: {
    getProvider: jest.fn().mockReturnValue({
      upload: jest.fn(),
      delete: jest.fn(),
      getDownloadUrl: jest.fn(),
    }),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = fileMetadataRepository as jest.Mocked<typeof fileMetadataRepository>;

describe('FileUploadService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated files', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      } as any);

      const result = await fileUploadService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
    });
  });

  describe('findById', () => {
    it('should return file by id', async () => {
      mockedRepo.findById.mockResolvedValue({ id: 1 } as any);

      const result = await fileUploadService.findById(1);

      expect(result).toEqual({ id: 1 });
    });
  });
});
