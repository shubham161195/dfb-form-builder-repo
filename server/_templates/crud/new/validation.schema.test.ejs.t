---
to: src/tests/unit/validations/<%= h.changeCase.kebab(name) %>.schema.test.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
const plural = h.inflection.pluralize(entity);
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
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const firstRequiredField = apiFields.find(f => {
  const fn = f.split(':')[0].trim();
  const type = (f.split(':')[1] || 'string').trim().toLowerCase();
  return !isRelationId(fn, type) && !fn.includes('description') && !fn.toLowerCase().startsWith('image') && type !== 'json';
});
const firstFieldName = firstRequiredField ? firstRequiredField.split(':')[0].trim() : 'name';
const secondRequiredField = apiFields.find(f => {
  const fn = f.split(':')[0].trim();
  const type = (f.split(':')[1] || 'string').trim().toLowerCase();
  return fn !== firstFieldName && !isRelationId(fn, type) && !fn.includes('description') && !fn.toLowerCase().startsWith('image') && type !== 'json';
});
const secondFieldName = secondRequiredField ? secondRequiredField.split(':')[0].trim() : null;
const validCreateBody = apiFields
  .filter(f => {
    const fn = f.split(':')[0].trim();
    const type = (f.split(':')[1] || 'string').trim().toLowerCase();
    return !isRelationId(fn, type) && !fn.includes('description') && !fn.toLowerCase().startsWith('image') && type !== 'json';
  })
  .map(f => {
    const fn = f.split(':')[0].trim();
    if (fn.includes('code')) {
      return `${fn}: 's001'`;
    }
    return `${fn}: 'Sample'`;
  })
  .join(', ');
const invalidCreateBody = secondFieldName
  ? `{ ${secondFieldName}: ${secondFieldName.includes('code') ? "'s001'" : "'Sample'"} }`
  : `{ ${firstFieldName}: '' }`;
%>
import {
  create<%= pascalEntity %>Schema,
  update<%= pascalEntity %>Schema,
  list<%= h.changeCase.pascal(plural) %>Schema,
} from '@application/validations/<%= h.changeCase.kebab(name) %>.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('<%= h.changeCase.kebab(name) %>.schema', () => {
  describe('create<%= pascalEntity %>Schema', () => {
    it('should accept valid <%= entity %> payload', () => {
      const result = create<%= pascalEntity %>Schema.safeParse({
        body: { <%- validCreateBody %> },
      });
      expect(result.success).toBe(true);
<% if (hasCodeField) { %>
      if (result.success) {
        const codeField = Object.keys(result.data.body).find((key) => key.includes('code'));
        if (codeField) {
          expect(result.data.body[codeField as keyof typeof result.data.body]).toBe('S001');
        }
      }
<% } %>
    });

    it('should reject missing required fields', () => {
      expectInvalid(create<%= pascalEntity %>Schema, {
        body: <%- invalidCreateBody %>,
      });
    });
  });

  describe('update<%= pascalEntity %>Schema', () => {
    it('should parse id from params', () => {
      const result = update<%= pascalEntity %>Schema.safeParse({
        params: { id: '10' },
        body: { <%= firstFieldName %>: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(update<%= pascalEntity %>Schema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('list<%= h.changeCase.pascal(plural) %>Schema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(list<%= h.changeCase.pascal(plural) %>Schema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(list<%= h.changeCase.pascal(plural) %>Schema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
