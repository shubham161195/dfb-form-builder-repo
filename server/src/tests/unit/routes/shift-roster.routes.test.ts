
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/shift-roster.controller', () => ({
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

import router from '@routes/shift-roster.routes';
import shiftRosterController from '@controllers/shift-roster.controller';

describe('ShiftRoster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/shift-rosters', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (shiftRosterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-rosters/export/excel');
    expect(shiftRosterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (shiftRosterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-rosters/import');
    expect(shiftRosterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (shiftRosterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/shift-rosters/import');
    expect(shiftRosterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (shiftRosterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-rosters/');
    expect(shiftRosterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (shiftRosterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-rosters/1');
    expect(shiftRosterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (shiftRosterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/shift-rosters/').send({ staff_name: 'Sample' });
    expect(shiftRosterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (shiftRosterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/shift-rosters/1').send({ staff_name: 'Updated' });
    expect(shiftRosterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (shiftRosterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/shift-rosters/1');
    expect(shiftRosterController.delete).toHaveBeenCalled();
  });
});
