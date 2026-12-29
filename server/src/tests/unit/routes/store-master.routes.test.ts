
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/store-master.controller', () => ({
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

import router from '@routes/store-master.routes';
import storeMasterController from '@controllers/store-master.controller';

describe('StoreMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/store-masters', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (storeMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-masters/export/excel');
    expect(storeMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (storeMasterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-masters/import');
    expect(storeMasterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (storeMasterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/store-masters/import');
    expect(storeMasterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (storeMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-masters/');
    expect(storeMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (storeMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-masters/1');
    expect(storeMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (storeMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/store-masters/').send({ store_type: 'Sample', bl_code: 'S001' });
    expect(storeMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (storeMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/store-masters/1').send({ store_type: 'Updated' });
    expect(storeMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (storeMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/store-masters/1');
    expect(storeMasterController.delete).toHaveBeenCalled();
  });
});
