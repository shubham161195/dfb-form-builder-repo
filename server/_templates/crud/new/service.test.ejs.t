---
to: src/tests/unit/services/<%= h.changeCase.kebab(name) %>.service.test.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
const repoVar = h.changeCase.camel(entity) + 'Repository';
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
const firstRequiredField = apiFields.find(f => {
  const fn = f.split(':')[0].trim();
  return !isRelationId(fn, f.split(':')[1]) && !fn.includes('description');
});
const createPayloadFields = apiFields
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
  .join(', ');
const mockRecordFields = apiFields
  .map(f => {
    const fn = f.split(':')[0].trim();
    if (fn.includes('code')) {
      return `${fn}: 'S001'`;
    }
    if (fn.includes('description') || isRelationId(fn, f.split(':')[1])) {
      return `${fn}: null`;
    }
    return `${fn}: 'Sample'`;
  })
  .join(', ');
%>
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    <%= statusEnum %>: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/<%= h.changeCase.kebab(entity) %>.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),
    findByIdUnscoped: jest.fn(),
<% if (hasParentId) { %>
    findWithHierarchy: jest.fn(),
    findChildren: jest.fn(),
    findAllForTree: jest.fn(),
    findRootRecords: jest.fn(),
    hasChildren: jest.fn(),
<% } %>
    update: jest.fn(),
    softDelete: jest.fn(),
<% if (hasCodeField) { %>
    codeExists: jest.fn(),
<% } %>
<% if (hasNameField) { %>
    nameExists: jest.fn(),
<% } %>
  },
}));

jest.mock('@services/approval-orchestrator.service', () => ({
  __esModule: true,
  default: {
    submit: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
  },
}));

jest.mock('@repositories/approval-request.repository', () => ({
  __esModule: true,
  default: {
    findById: jest.fn(),
    findPendingByEntityIds: jest.fn().mockResolvedValue(new Map()),
    findLatestByEntityIds: jest.fn().mockResolvedValue(new Map()),
    findPendingCreates: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: {
    isCassandraEnabled: jest.fn().mockReturnValue(true),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import <%= h.changeCase.camel(name) %>Service from '@services/<%= h.changeCase.kebab(name) %>.service';
import <%= repoVar %> from '@repositories/<%= h.changeCase.kebab(entity) %>.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

const mockedRepo = <%= repoVar %> as jest.Mocked<typeof <%= repoVar %>>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('<%= pascal %>Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a <%= entity %>', async () => {
      const record = { id: 1, <%- mockRecordFields %> };
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      const result = await <%= h.changeCase.camel(name) %>Service.create(
        { <%- createPayloadFields %> },
        actor as never
      );

      expect(mockedOrchestrator.submit).toHaveBeenCalled();
      expect(result).toEqual({
        kind: 'applied',
        data: record,
        approvalRequestId: 1,
        requestNo: 'APR-0',
      });
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await <%= h.changeCase.camel(name) %>Service.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, <%- mockRecordFields %> };
<% if (hasParentId) { %>
      mockedRepo.findWithHierarchy.mockResolvedValue(record as never);

      const result = await <%= h.changeCase.camel(name) %>Service.findById(1);

      expect(mockedRepo.findWithHierarchy).toHaveBeenCalledWith(1);
<% } else { %>
      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await <%= h.changeCase.camel(name) %>Service.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);
<% } %>
      expect(result).toEqual(record);
    });
  });
<% if (hasCodeField) { %>

  describe('isCodeExists', () => {
    it('should return true when code exists', async () => {
      mockedRepo.codeExists.mockResolvedValue(true);
      await expect(<%= h.changeCase.camel(name) %>Service.isCodeExists('S001')).resolves.toBe(true);
    });

    it('should return false when code does not exist', async () => {
      mockedRepo.codeExists.mockResolvedValue(false);
      await expect(<%= h.changeCase.camel(name) %>Service.isCodeExists('S001')).resolves.toBe(false);
    });
  });
<% } %>
<% if (hasNameField && !hasCodeField) { %>

  describe('isNameExists', () => {
    it('should return true when name exists', async () => {
      mockedRepo.nameExists.mockResolvedValue(true);
      await expect(<%= h.changeCase.camel(name) %>Service.isNameExists('Sample')).resolves.toBe(true);
    });
  });
<% } %>
});
