
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/bos-store.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findAllActive: jest.fn(),
    exportExcel: jest.fn(),
    downloadImportTemplate: jest.fn(),
    importFile: jest.fn(),
    approveApproval: jest.fn(),
    rejectApproval: jest.fn(),
    updateStatus: jest.fn(),

  },
}));

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
  requirePermission: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  attachPermissions: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/validateRequest', () => ({
  validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/encryptDecrypt.middleware', () => ({
  encryptCustomResponseBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  optionalDecryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/upload.middleware', () => ({
  ALLOWED_MIME_TYPES: { images: ['image/jpeg', 'image/png'] },
  FILE_SIZE_LIMITS: { images: 5 * 1024 * 1024 },
  upload: {
    importFile: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    fields: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
}));

import router from '@routes/bos-store.routes';
import bosStoreController from '@controllers/bos-store.controller';

describe('BosStore routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/bos-stores', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (bosStoreController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/bos-stores/export/excel');
    expect(bosStoreController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (bosStoreController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/bos-stores/import');
    expect(bosStoreController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (bosStoreController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/bos-stores/import');
    expect(bosStoreController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (bosStoreController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/bos-stores/');
    expect(bosStoreController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (bosStoreController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/bos-stores/1');
    expect(bosStoreController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (bosStoreController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/bos-stores/').send({ store_name: 'Sample' });
    expect(bosStoreController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (bosStoreController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/bos-stores/1').send({ store_name: 'Updated' });
    expect(bosStoreController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (bosStoreController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/bos-stores/1');
    expect(bosStoreController.delete).toHaveBeenCalled();
  });
});
