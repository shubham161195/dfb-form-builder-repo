---
to: src/tests/unit/controller/<%= h.changeCase.kebab(name) %>.controller.test.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const serviceVar = h.changeCase.camel(name) + 'Service';
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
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
const uniqueCheckMethod = hasCodeField ? 'isCodeExists' : hasNameField ? 'isNameExists' : null;
const codeField = apiFields.find(f => f.split(':')[0].trim().includes('code'));
const nameField = apiFields.find(f => f.split(':')[0].trim() === 'name');
const uniqueFieldName = codeField
  ? codeField.split(':')[0].trim()
  : nameField
    ? nameField.split(':')[0].trim()
    : null;
const createBodyFields = apiFields
  .filter(f => {
    const fn = f.split(':')[0].trim();
    return !isRelationId(fn, f.split(':')[1]) && !fn.includes('description');
  })
  .slice(0, 2)
  .map(f => {
    const fn = f.split(':')[0].trim();
    if (fn.includes('code')) {
      return `${fn}: 's001'`;
    }
    return `${fn}: 'Sample'`;
  })
  .join(',\n          ');
const mockRecordFields = apiFields.map(f => {
  const fn = f.split(':')[0].trim();
  const type = (f.split(':')[1] || 'string').trim();
  if (type === 'number') {
    return `${fn}: 1`;
  }
  if (type === 'boolean') {
    return `${fn}: true`;
  }
  if (fn.includes('code')) {
    return `${fn}: 'S001'`;
  }
  if (fn.includes('description') || isRelationId(fn, type)) {
    return `${fn}: null`;
  }
  return `${fn}: 'Sample'`;
}).join(',\n    ');
%>
jest.mock('@services/<%= h.changeCase.kebab(name) %>.service', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
<% if (hasCodeField) { %>
    isCodeExists: jest.fn(),
<% } %>
<% if (hasNameField && !hasCodeField) { %>
    isNameExists: jest.fn(),
<% } %>
<% if (hasParentId) { %>
    findTree: jest.fn(),
    findRootRecords: jest.fn(),
    findChildren: jest.fn(),
    findAllDescendants: jest.fn(),
<% } %>
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import { Response } from 'express';

import <%= h.changeCase.camel(name) %>Controller from '@controllers/<%= h.changeCase.kebab(name) %>.controller';
import <%= serviceVar %> from '@services/<%= h.changeCase.kebab(name) %>.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = <%= serviceVar %> as jest.Mocked<typeof <%= serviceVar %>>;

describe('<%= pascal %>Controller', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    <%- mockRecordFields %>,
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated <%= h.inflection.pluralize(entity) %>', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await <%= h.changeCase.camel(name) %>Controller.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await <%= h.changeCase.camel(name) %>Controller.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {
<% if (uniqueCheckMethod && uniqueFieldName) { %>
    it('should return conflict when <%= uniqueFieldName.replace(/_/g, ' ') %> exists', async () => {
      mockedService.<%= uniqueCheckMethod %>.mockResolvedValue(true);

      await <%= h.changeCase.camel(name) %>Controller.create(
        mockRequest({
          body: { <%- createBodyFields %> },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });

<% } %>
    it('should create <%= entity %> successfully', async () => {
<% if (uniqueCheckMethod) { %>
      mockedService.<%= uniqueCheckMethod %>.mockResolvedValue(false);
<% } %>
      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await <%= h.changeCase.camel(name) %>Controller.create(
        mockRequest({
          body: { <%- createBodyFields %> },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when <%= entity %> does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await <%= h.changeCase.camel(name) %>Controller.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when <%= entity %> does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await <%= h.changeCase.camel(name) %>Controller.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
