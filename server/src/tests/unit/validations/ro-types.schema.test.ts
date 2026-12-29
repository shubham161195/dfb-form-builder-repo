
import {
  createRoTypesSchema,
  updateRoTypesSchema,
  listRoTypesSchema,
} from '@application/validations/ro-types.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('ro-types.schema', () => {
  describe('createRoTypesSchema', () => {
    it('should accept valid ro_types payload', () => {
      const result = createRoTypesSchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createRoTypesSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateRoTypesSchema', () => {
    it('should parse id from params', () => {
      const result = updateRoTypesSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateRoTypesSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listRoTypesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listRoTypesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listRoTypesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
