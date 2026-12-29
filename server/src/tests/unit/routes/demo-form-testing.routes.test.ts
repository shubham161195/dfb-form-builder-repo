
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/demo-form-testing.controller', () => ({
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

import router from '@routes/demo-form-testing.routes';
import demoFormTestingController from '@controllers/demo-form-testing.controller';

describe('DemoFormTesting routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/demo-form-testings', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (demoFormTestingController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/demo-form-testings/export/excel');
    expect(demoFormTestingController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (demoFormTestingController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/demo-form-testings/import');
    expect(demoFormTestingController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (demoFormTestingController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/demo-form-testings/import');
    expect(demoFormTestingController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (demoFormTestingController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/demo-form-testings/');
    expect(demoFormTestingController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (demoFormTestingController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/demo-form-testings/1');
    expect(demoFormTestingController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (demoFormTestingController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/demo-form-testings/').send({ name: 'Sample' });
    expect(demoFormTestingController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (demoFormTestingController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/demo-form-testings/1').send({ name: 'Updated' });
    expect(demoFormTestingController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (demoFormTestingController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/demo-form-testings/1');
    expect(demoFormTestingController.delete).toHaveBeenCalled();
  });
});
