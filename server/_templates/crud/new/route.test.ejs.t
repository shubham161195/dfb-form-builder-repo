---
to: src/tests/unit/routes/<%= h.changeCase.kebab(name) %>.routes.test.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const plural = h.inflection.pluralize(entity);
const pluralKebab = h.changeCase.kebab(plural);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
function isRelationId(fieldName, fieldType) {
  const fn = String(fieldName || '').trim();
  if (!fn.endsWith('_id') || ['parent_id', 'created_by', 'updated_by'].includes(fn)) return false;
  const raw = String(fieldType || '').trim().toLowerCase().replace(/\?$/, '');
  if (raw !== 'number' && raw !== 'numner') return false;
  const related = fn.slice(0, -3).replace(/_/g, '-');
  const self = String(name || '').replace(/-master$/, '');
  return related !== self;
}
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const firstRequiredField = apiFields.find(f => {
  const fn = f.split(':')[0].trim();
  const type = (f.split(':')[1] || 'string').trim().toLowerCase();
  return !isRelationId(fn, type) && !fn.includes('description') && !fn.toLowerCase().startsWith('image') && type !== 'json';
});
const firstFieldName = firstRequiredField ? firstRequiredField.split(':')[0].trim() : 'name';
const codeField = apiFields.find(f => f.split(':')[0].trim().includes('code'));
const createBodyField = codeField
  ? `{ ${firstFieldName}: 'Sample', ${codeField.split(':')[0].trim()}: 'S001' }`
  : `{ ${firstFieldName}: 'Sample' }`;
%>
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/<%= h.changeCase.kebab(name) %>.controller', () => ({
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
<% if (hasParentId) { %>
    find<%= pascalEntity %>Tree: jest.fn(),
    findRoot<%= h.changeCase.pascal(plural) %>: jest.fn(),
    findChildren: jest.fn(),
    findAllDescendants: jest.fn(),
<% } %>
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

import router from '@routes/<%= h.changeCase.kebab(name) %>.routes';
import <%= h.changeCase.camel(name) %>Controller from '@controllers/<%= h.changeCase.kebab(name) %>.controller';

describe('<%= pascal %> routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/<%= pluralKebab %>', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });

<% if (hasParentId) { %>
  it('GET /tree should call find<%= pascalEntity %>Tree', async () => {
    (<%= h.changeCase.camel(name) %>Controller.find<%= pascalEntity %>Tree as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/tree');
    expect(<%= h.changeCase.camel(name) %>Controller.find<%= pascalEntity %>Tree).toHaveBeenCalled();
  });

  it('GET /roots/list should call findRoot<%= h.changeCase.pascal(plural) %>', async () => {
    (<%= h.changeCase.camel(name) %>Controller.findRoot<%= h.changeCase.pascal(plural) %> as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/roots/list');
    expect(<%= h.changeCase.camel(name) %>Controller.findRoot<%= h.changeCase.pascal(plural) %>).toHaveBeenCalled();
  });

<% } %>
  it('GET /export/excel should call exportExcel', async () => {
    (<%= h.changeCase.camel(name) %>Controller.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/export/excel');
    expect(<%= h.changeCase.camel(name) %>Controller.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (<%= h.changeCase.camel(name) %>Controller.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/import');
    expect(<%= h.changeCase.camel(name) %>Controller.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (<%= h.changeCase.camel(name) %>Controller.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/<%= pluralKebab %>/import');
    expect(<%= h.changeCase.camel(name) %>Controller.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (<%= h.changeCase.camel(name) %>Controller.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/');
    expect(<%= h.changeCase.camel(name) %>Controller.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (<%= h.changeCase.camel(name) %>Controller.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/1');
    expect(<%= h.changeCase.camel(name) %>Controller.findById).toHaveBeenCalled();
  });
<% if (hasParentId) { %>

  it('GET /:id/children should call findChildren', async () => {
    (<%= h.changeCase.camel(name) %>Controller.findChildren as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/1/children');
    expect(<%= h.changeCase.camel(name) %>Controller.findChildren).toHaveBeenCalled();
  });

  it('GET /:id/descendants should call findAllDescendants', async () => {
    (<%= h.changeCase.camel(name) %>Controller.findAllDescendants as jest.Mock).mockImplementation(ok);
    await request(app).get('/<%= pluralKebab %>/1/descendants');
    expect(<%= h.changeCase.camel(name) %>Controller.findAllDescendants).toHaveBeenCalled();
  });
<% } %>

  it('POST / should call create', async () => {
    (<%= h.changeCase.camel(name) %>Controller.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/<%= pluralKebab %>/').send(<%- createBodyField %>);
    expect(<%= h.changeCase.camel(name) %>Controller.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (<%= h.changeCase.camel(name) %>Controller.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/<%= pluralKebab %>/1').send({ <%= firstFieldName %>: 'Updated' });
    expect(<%= h.changeCase.camel(name) %>Controller.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (<%= h.changeCase.camel(name) %>Controller.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/<%= pluralKebab %>/1');
    expect(<%= h.changeCase.camel(name) %>Controller.delete).toHaveBeenCalled();
  });
});
