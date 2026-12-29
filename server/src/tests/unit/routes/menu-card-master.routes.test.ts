
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/menu-card-master.controller', () => ({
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

import router from '@routes/menu-card-master.routes';
import menuCardMasterController from '@controllers/menu-card-master.controller';

describe('MenuCardMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/menu-cards', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (menuCardMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/menu-cards/export/excel');
    expect(menuCardMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (menuCardMasterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/menu-cards/import');
    expect(menuCardMasterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (menuCardMasterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/menu-cards/import');
    expect(menuCardMasterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (menuCardMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/menu-cards/');
    expect(menuCardMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (menuCardMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/menu-cards/1');
    expect(menuCardMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (menuCardMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/menu-cards/').send({ name: 'Sample' });
    expect(menuCardMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (menuCardMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/menu-cards/1').send({ name: 'Updated' });
    expect(menuCardMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (menuCardMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/menu-cards/1');
    expect(menuCardMasterController.delete).toHaveBeenCalled();
  });
});
