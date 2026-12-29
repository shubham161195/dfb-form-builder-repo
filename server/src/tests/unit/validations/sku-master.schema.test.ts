
import {
  createSkuSchema,
  updateSkuSchema,
  listSkusSchema,
} from '@application/validations/sku-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('sku-master.schema', () => {
  describe('createSkuSchema', () => {
    it('should accept valid sku + recipe payload', () => {
      const result = createSkuSchema.safeParse({
        body: {
          name: 'Sample',
          version: '1.0',
          recipe_name: 'Base Recipe',
          recipe_preparation: 'Mix ingredients',
          image_id1: 1,
        },
      });
      expect(result.success).toBe(true);
    });

    it('should reject create without recipe fields', () => {
      expectInvalid(createSkuSchema, {
        body: { name: 'Sample' },
      });
    });

    it('should reject create without recipe_preparation', () => {
      expectInvalid(createSkuSchema, {
        body: {
          name: 'Sample',
          version: '1.0',
          recipe_name: 'Base Recipe',
        },
      });
    });

    it('should reject missing required fields', () => {
      expectInvalid(createSkuSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateSkuSchema', () => {
    it('should parse id from params', () => {
      const result = updateSkuSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateSkuSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });

    it('should require recipe_id when recipe fields are sent on update', () => {
      expectInvalid(updateSkuSchema, {
        params: { id: '10' },
        body: { recipe_name: 'Updated' },
      });
    });

    it('should accept update with recipe_id and recipe fields', () => {
      expectValid(updateSkuSchema, {
        params: { id: '10' },
        body: {
          recipe_id: '5',
          version: '2.0',
          recipe_name: 'Updated',
          recipe_preparation: 'Bake for 20 minutes',
        },
      });
    });
  });

  describe('listSkusSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listSkusSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listSkusSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
