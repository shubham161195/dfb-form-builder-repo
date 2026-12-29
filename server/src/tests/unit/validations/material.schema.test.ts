
import {
  createMaterialSchema,
  updateMaterialSchema,
  listMaterialsSchema,
} from '@application/validations/material.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('material.schema', () => {
  describe('createMaterialSchema', () => {
    it('should accept valid material payload', () => {
      const result = createMaterialSchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createMaterialSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateMaterialSchema', () => {
    it('should parse id from params', () => {
      const result = updateMaterialSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateMaterialSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listMaterialsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listMaterialsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listMaterialsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
