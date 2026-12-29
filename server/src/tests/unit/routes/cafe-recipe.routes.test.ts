
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/cafe-recipe.controller', () => ({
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

import router from '@routes/cafe-recipe.routes';
import cafeRecipeController from '@controllers/cafe-recipe.controller';

describe('CafeRecipe routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/cafe-recipes', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (cafeRecipeController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/cafe-recipes/export/excel');
    expect(cafeRecipeController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (cafeRecipeController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/cafe-recipes/import');
    expect(cafeRecipeController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (cafeRecipeController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/cafe-recipes/import');
    expect(cafeRecipeController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (cafeRecipeController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/cafe-recipes/');
    expect(cafeRecipeController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (cafeRecipeController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/cafe-recipes/1');
    expect(cafeRecipeController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (cafeRecipeController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/cafe-recipes/').send({ recipe_name: 'Sample' });
    expect(cafeRecipeController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (cafeRecipeController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/cafe-recipes/1').send({ recipe_name: 'Updated' });
    expect(cafeRecipeController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (cafeRecipeController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/cafe-recipes/1');
    expect(cafeRecipeController.delete).toHaveBeenCalled();
  });
});
