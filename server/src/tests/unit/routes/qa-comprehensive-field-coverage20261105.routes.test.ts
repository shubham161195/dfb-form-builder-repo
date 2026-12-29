
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/qa-comprehensive-field-coverage20261105.controller', () => ({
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

import router from '@routes/qa-comprehensive-field-coverage20261105.routes';
import qaComprehensiveFieldCoverage20261105Controller from '@controllers/qa-comprehensive-field-coverage20261105.controller';

describe('QaComprehensiveFieldCoverage20261105 routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/qa-comprehensive-field-coverage20261105s', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/qa-comprehensive-field-coverage20261105s/export/excel');
    expect(qaComprehensiveFieldCoverage20261105Controller.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/qa-comprehensive-field-coverage20261105s/import');
    expect(qaComprehensiveFieldCoverage20261105Controller.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/qa-comprehensive-field-coverage20261105s/import');
    expect(qaComprehensiveFieldCoverage20261105Controller.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/qa-comprehensive-field-coverage20261105s/');
    expect(qaComprehensiveFieldCoverage20261105Controller.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/qa-comprehensive-field-coverage20261105s/1');
    expect(qaComprehensiveFieldCoverage20261105Controller.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/qa-comprehensive-field-coverage20261105s/').send({ state: 'Sample' });
    expect(qaComprehensiveFieldCoverage20261105Controller.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/qa-comprehensive-field-coverage20261105s/1').send({ state: 'Updated' });
    expect(qaComprehensiveFieldCoverage20261105Controller.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (qaComprehensiveFieldCoverage20261105Controller.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/qa-comprehensive-field-coverage20261105s/1');
    expect(qaComprehensiveFieldCoverage20261105Controller.delete).toHaveBeenCalled();
  });
});
