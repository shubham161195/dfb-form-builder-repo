import express from 'express';
import request from 'supertest';

jest.mock('@controllers/dynamic-form-builder.controller', () => {
  const handler = (
    _req: unknown,
    res: { status: (code: number) => { json: (body: unknown) => void } }
  ) => res.status(200).json({ success: true });
  return {
    __esModule: true,
    default: Object.fromEntries(
      [
        'listInputTypes',
        'createInputType',
        'updateInputType',
        'updateInputTypeStatus',
        'deleteInputType',
        'listValidations',
        'createValidation',
        'updateValidation',
        'updateValidationStatus',
        'deleteValidation',
        'listJsEvents',
        'createJsEvent',
        'updateJsEvent',
        'updateJsEventStatus',
        'deleteJsEvent',
        'listForms',
        'getForm',
        'createForm',
        'updateForm',
        'updateFormStatus',
        'deleteForm',
        'publishForm',
        'submitForm',
        'listSubmissions',
        'listAllSubmissions',
        'listAuditLogs',
        'getSubmission',
        'uploadFormFile',
        'createNextDraft',
        'lookupFieldOptions',
      ].map((name) => [name, jest.fn(handler)])
    ),
  };
});

jest.mock('@controllers/module-creation.controller', () => {
  const handler = (
    _req: unknown,
    res: { status: (code: number) => { json: (body: unknown) => void } }
  ) => res.status(200).json({ success: true });
  return {
    __esModule: true,
    default: {
      createModule: jest.fn(handler),
      getModuleCreationJob: jest.fn(handler),
      getLatestModuleCreationJob: jest.fn(handler),
      checkModuleExists: jest.fn(handler),
    },
  };
});

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
  authorize: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  optionalAuthenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
  requirePermission: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/validateRequest', () => ({
  validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/encryptDecrypt.middleware', () => {
  const actual = jest.requireActual('@middleware/encryptDecrypt.middleware') as Record<
    string,
    unknown
  >;
  return {
    ...actual,
    optionalDecryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
    optionalDecryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  };
});

import { buildEncryptedQueryParams } from '@middleware/encryptDecrypt.middleware';
import dynamicFormBuilderController from '@controllers/dynamic-form-builder.controller';
import moduleCreationController from '@controllers/module-creation.controller';
import dynamicFormBuilderRoutes from '@routes/dynamic-form-builder.routes';

describe('Dynamic Form Builder routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', dynamicFormBuilderRoutes);
  app.use('/api/v1/forms', (_req, res) => res.status(202).json({ legacy: true }));

  beforeEach(() => jest.clearAllMocks());

  it('routes catalog list and mutation endpoints', async () => {
    await request(app).get('/api/v1/input-types');
    await request(app).post('/api/v1/validations').send({ code: 'min', label: 'Minimum' });
    await request(app).post('/api/v1/js-events').send({ code: 'onchange', label: 'Change' });
    await request(app).patch('/api/v1/js-events/event_1/status').send({ status: 'inactive' });

    expect(dynamicFormBuilderController.listInputTypes).toHaveBeenCalled();
    expect(dynamicFormBuilderController.createValidation).toHaveBeenCalled();
    expect(dynamicFormBuilderController.createJsEvent).toHaveBeenCalled();
    expect(dynamicFormBuilderController.updateJsEventStatus).toHaveBeenCalled();
  });

  it('routes public form fetch and versioned submissions', async () => {
    await request(app).get('/api/v1/forms/form_1?version=2');
    await request(app)
      .post('/api/v1/forms/form_1/submissions')
      .send({ data: { name: 'Ada' } });

    expect(dynamicFormBuilderController.getForm).toHaveBeenCalled();
    expect(dynamicFormBuilderController.submitForm).toHaveBeenCalled();
  });

  it('routes module creation jobs and their status lookups', async () => {
    await request(app).get('/api/v1/forms/module_creation/exists').query({ module_name: 'Employee Management' });
    await request(app).post('/api/v1/forms/module_creation').send({
      module_name: 'User Management',
      form_id: 'form-1',
      fields: [{ name: 'name', type: 'string' }],
    });
    await request(app).get('/api/v1/forms/module_creation/status').query({
      module_name: 'User Management',
      form_id: 'form-1',
    });
    await request(app).get('/api/v1/forms/module_creation/123e4567-e89b-12d3-a456-426614174000');

    expect(moduleCreationController.createModule).toHaveBeenCalled();
    expect(moduleCreationController.getLatestModuleCreationJob).toHaveBeenCalled();
    expect(moduleCreationController.getModuleCreationJob).toHaveBeenCalled();
    expect(moduleCreationController.checkModuleExists).toHaveBeenCalled();
  });

  it('routes cross-form submissions and audit log lists', async () => {
    await request(app).get('/api/v1/submissions');
    await request(app).get('/api/v1/audit-logs');

    expect(dynamicFormBuilderController.listAllSubmissions).toHaveBeenCalled();
    expect(dynamicFormBuilderController.listAuditLogs).toHaveBeenCalled();
  });

  it('routes status and hard-delete endpoints', async () => {
    await request(app).patch('/api/v1/input-types/input_1/status').send({ status: 'inactive' });
    await request(app).delete('/api/v1/validations/validation_1');
    await request(app).patch('/api/v1/forms/form_1/status').send({ status: 'active' });
    await request(app).delete('/api/v1/forms/form_1');

    expect(dynamicFormBuilderController.updateInputTypeStatus).toHaveBeenCalled();
    expect(dynamicFormBuilderController.deleteValidation).toHaveBeenCalled();
    expect(dynamicFormBuilderController.updateFormStatus).toHaveBeenCalled();
    expect(dynamicFormBuilderController.deleteForm).toHaveBeenCalled();
  });

  it('lists dynamic forms when encrypted query is pagination', async () => {
    const { request_data } = buildEncryptedQueryParams({
      page: '1',
      per_page: '100',
      sort: 'updatedAt',
      order: 'desc',
    });

    await request(app).get(`/api/v1/forms?request_data=${encodeURIComponent(request_data)}`);

    expect(dynamicFormBuilderController.listForms).toHaveBeenCalled();
  });

  it('preserves the legacy encrypted static-form lookup', async () => {
    const { request_data } = buildEncryptedQueryParams({ formaction: 'state-form' });
    const response = await request(app).get(
      `/api/v1/forms?request_data=${encodeURIComponent(request_data)}`
    );

    expect(response.status).toBe(202);
    expect(response.body).toEqual({ legacy: true });
    expect(dynamicFormBuilderController.listForms).not.toHaveBeenCalled();
  });
});
