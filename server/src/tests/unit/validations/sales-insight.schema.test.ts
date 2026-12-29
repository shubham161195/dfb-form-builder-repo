
import {
  createSalesInsightSchema,
  updateSalesInsightSchema,
  listSalesInsightsSchema,
} from '@application/validations/sales-insight.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('sales-insight.schema', () => {
  describe('createSalesInsightSchema', () => {
    it('should accept valid salesInsight payload', () => {
      const result = createSalesInsightSchema.safeParse({
        body: { report_name: 'Sample', store_name: 'Sample', product_name: 'Sample', period: 'Sample', sales_amount: 'Sample', mailer_note: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createSalesInsightSchema, {
        body: { store_name: 'Sample' },
      });
    });
  });

  describe('updateSalesInsightSchema', () => {
    it('should parse id from params', () => {
      const result = updateSalesInsightSchema.safeParse({
        params: { id: '10' },
        body: { report_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateSalesInsightSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listSalesInsightsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listSalesInsightsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listSalesInsightsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
