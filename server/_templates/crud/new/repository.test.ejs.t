---
to: src/tests/unit/repositories/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>.repository.test.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const prismaDelegate = h.changeCase.camel(name);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
const codeSample = 'S001';
function normalizeFieldType(fieldType, fieldName) {
  const raw = (fieldType || 'string').trim().toLowerCase().replace(/\?$/, '');
  if (/phone|mobile/.test(fieldName.toLowerCase())) return 'string';
  if (raw === 'number' || raw === 'numner') return 'number';
  if (raw === 'boolean') return 'boolean';
  if (raw === 'json') return 'json';
  return 'string';
}
function isImageField(fieldName) {
  return fieldName.trim().toLowerCase().startsWith('image');
}
const searchableFields = apiFields
  .map((field) => {
    const fieldName = field.split(':')[0].trim();
    const prismaField = h.changeCase.camel(fieldName);
    const fieldType = normalizeFieldType(field.split(':')[1], fieldName);
    return { prismaField, fieldType, fieldName };
  })
  .filter(
    (f) =>
      f.fieldType !== 'number' &&
      f.fieldType !== 'boolean' &&
      f.fieldType !== 'json' &&
      !isImageField(f.fieldName)
  )
  .map((f) => f.prismaField);
const defaultSearchFieldsJson = JSON.stringify(
  searchableFields.length > 0 ? searchableFields : ['id']
);
%>
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();
const mockStorage = {
  exists: jest.fn(),
  download: jest.fn(),
};

jest.mock('@config/storage', () => ({
  getStorageProvider: () => mockStorage,
}));

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    <%= prismaDelegate %>: {
      findUnique: jest.fn(),
      findFirst: findFirstMock,
      findMany: findManyMock,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: countMock,
    },
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import <%= h.changeCase.camel(entity) %>Repository from '@repositories/<%= h.changeCase.kebab(entity) %>.repository';

describe('<%= pascal %>Repository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: '<%= name %>', searchFields: <%- defaultSearchFieldsJson %> })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated <%= h.inflection.pluralize(entity) %>', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await <%= h.changeCase.camel(entity) %>Repository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter from JSON config', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await <%= h.changeCase.camel(entity) %>Repository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(mockStorage.download).toHaveBeenCalledWith('search/<%= name %>-search.json');
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });
  });
<% if (hasCodeField) { %>

  describe('codeExists', () => {
    it('should return true when <%= entity %> code exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(<%= h.changeCase.camel(entity) %>Repository.codeExists('<%= codeSample %>')).resolves.toBe(true);
    });

    it('should return false when <%= entity %> code does not exist', async () => {
      findFirstMock.mockResolvedValue(null);

      await expect(<%= h.changeCase.camel(entity) %>Repository.codeExists('<%= codeSample %>')).resolves.toBe(false);
    });
  });
<% } %>
<% if (hasNameField && !hasCodeField) { %>

  describe('nameExists', () => {
    it('should return true when <%= entity %> name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(<%= h.changeCase.camel(entity) %>Repository.nameExists('Sample')).resolves.toBe(true);
    });
  });
<% } %>
});
