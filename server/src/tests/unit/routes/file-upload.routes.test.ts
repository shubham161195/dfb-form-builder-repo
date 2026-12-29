import express from 'express';
import request from 'supertest';

jest.mock('@controllers/file-upload.controller', () => ({
  __esModule: true,
  default: {
    findAll: jest.fn(),
    findMyFiles: jest.fn(),
    getStatistics: jest.fn(),
    findById: jest.fn(),
    download: jest.fn(),
    getDownloadUrl: jest.fn(),
    upload: jest.fn(),
    uploadMultiple: jest.fn(),
    getPresignedUploadUrl: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    hardDelete: jest.fn(),
  },
}));

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/validateRequest', () => ({
  validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/upload.middleware', () => ({
  upload: {
    single: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    array: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    multiple: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
}));

import router from '@routes/file-upload.routes';
import fileUploadController from '@controllers/file-upload.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('FileUpload routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/files', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (fileUploadController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, limit: 10 });
    await request(app).get('/files/').query(query);
    expect(fileUploadController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (fileUploadController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/files/1');
    expect(fileUploadController.findById).toHaveBeenCalled();
  });
});
