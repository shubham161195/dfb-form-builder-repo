
import {
  createPricePlanSchema,
  updatePricePlanSchema,
  listPricePlansSchema,
} from '@application/validations/price-plan.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('price-plan.schema', () => {
  describe('createPricePlanSchema', () => {
    it('should accept valid pricePlan payload', () => {
      const result = createPricePlanSchema.safeParse({
        body: { sku_name: 'Sample', cluster_name: 'Sample', base_price: 'Sample', channel: 'Sample', region: 'Sample', store_name: 'Sample', promo_price: 'Sample', start_date: 'Sample', end_date: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createPricePlanSchema, {
        body: { cluster_name: 'Sample' },
      });
    });
  });

  describe('updatePricePlanSchema', () => {
    it('should parse id from params', () => {
      const result = updatePricePlanSchema.safeParse({
        params: { id: '10' },
        body: { sku_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updatePricePlanSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listPricePlansSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listPricePlansSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listPricePlansSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
