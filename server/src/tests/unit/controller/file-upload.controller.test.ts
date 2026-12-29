import { Request, Response } from 'express';

import fileUploadController from '@controllers/file-upload.controller';
import fileUploadService from '@services/file-upload.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/file-upload.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = fileUploadService as jest.Mocked<typeof fileUploadService>;
const next = jest.fn();

describe('FileUploadController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated files', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
      } as any);

      await fileUploadController.findAll(
        mockRequest({ query: { page: '1', limit: '10' } }) as Request,
        res as Response,
        next
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return file when found', async () => {
      mockedService.findById.mockResolvedValue({ id: 1 } as any);

      await fileUploadController.findById(
        mockRequest({ params: { id: '1' } }) as Request,
        res as Response,
        next
      );

      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should return not found when file missing', async () => {
      mockedService.findById.mockResolvedValue(null);

      await fileUploadController.findById(
        mockRequest({ params: { id: '999' } }) as Request,
        res as Response,
        next
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
