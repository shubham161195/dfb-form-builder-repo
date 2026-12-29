
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/local-campaign.controller', () => ({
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

import router from '@routes/local-campaign.routes';
import localCampaignController from '@controllers/local-campaign.controller';

describe('LocalCampaign routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/local-campaigns', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (localCampaignController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/local-campaigns/export/excel');
    expect(localCampaignController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (localCampaignController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/local-campaigns/import');
    expect(localCampaignController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (localCampaignController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/local-campaigns/import');
    expect(localCampaignController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (localCampaignController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/local-campaigns/');
    expect(localCampaignController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (localCampaignController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/local-campaigns/1');
    expect(localCampaignController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (localCampaignController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/local-campaigns/').send({ offer_name: 'Sample' });
    expect(localCampaignController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (localCampaignController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/local-campaigns/1').send({ offer_name: 'Updated' });
    expect(localCampaignController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (localCampaignController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/local-campaigns/1');
    expect(localCampaignController.delete).toHaveBeenCalled();
  });
});
