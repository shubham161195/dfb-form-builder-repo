
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/hq-user.controller', () => ({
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

import router from '@routes/hq-user.routes';
import hqUserController from '@controllers/hq-user.controller';

describe('HqUser routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/hq-users', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (hqUserController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/hq-users/export/excel');
    expect(hqUserController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (hqUserController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/hq-users/import');
    expect(hqUserController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (hqUserController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/hq-users/import');
    expect(hqUserController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (hqUserController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/hq-users/');
    expect(hqUserController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (hqUserController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/hq-users/1');
    expect(hqUserController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (hqUserController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/hq-users/').send({ full_name: 'Sample' });
    expect(hqUserController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (hqUserController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/hq-users/1').send({ full_name: 'Updated' });
    expect(hqUserController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (hqUserController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/hq-users/1');
    expect(hqUserController.delete).toHaveBeenCalled();
  });
});
