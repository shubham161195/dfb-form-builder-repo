
import {
  createLoyaltySchemeSchema,
  updateLoyaltySchemeSchema,
  listLoyaltySchemesSchema,
} from '@application/validations/loyalty-scheme.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('loyalty-scheme.schema', () => {
  describe('createLoyaltySchemeSchema', () => {
    it('should accept valid loyaltyScheme payload', () => {
      const result = createLoyaltySchemeSchema.safeParse({
        body: { customer_name: 'Sample', tier_name: 'Sample', email: 'Sample', phone: 'Sample', loyalty_number: 'Sample', points_per_hundred: 'Sample', spend_threshold: 'Sample', offer_name: 'Sample', city: 'Sample', start_date: 'Sample', end_date: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createLoyaltySchemeSchema, {
        body: { tier_name: 'Sample' },
      });
    });
  });

  describe('updateLoyaltySchemeSchema', () => {
    it('should parse id from params', () => {
      const result = updateLoyaltySchemeSchema.safeParse({
        params: { id: '10' },
        body: { customer_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateLoyaltySchemeSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listLoyaltySchemesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listLoyaltySchemesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listLoyaltySchemesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
