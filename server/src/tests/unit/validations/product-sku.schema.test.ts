
import {
  createProductSkuSchema,
  updateProductSkuSchema,
  listProductSkusSchema,
} from '@application/validations/product-sku.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('product-sku.schema', () => {
  describe('createProductSkuSchema', () => {
    it('should accept valid productSku payload', () => {
      const result = createProductSkuSchema.safeParse({
        body: { sku_name: 'Sample', sku_id: 'Sample', category: 'Sample', details: 'Sample', start_date: 'Sample', end_date: 'Sample', size_variant: 'Sample', recipe_name: 'Sample', base_price: 'Sample', store_availability: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createProductSkuSchema, {
        body: { sku_id: 'Sample' },
      });
    });
  });

  describe('updateProductSkuSchema', () => {
    it('should parse id from params', () => {
      const result = updateProductSkuSchema.safeParse({
        params: { id: '10' },
        body: { sku_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateProductSkuSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listProductSkusSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listProductSkusSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listProductSkusSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
