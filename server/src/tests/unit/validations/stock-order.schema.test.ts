
import {
  createStockOrderSchema,
  updateStockOrderSchema,
  listStockOrdersSchema,
} from '@application/validations/stock-order.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('stock-order.schema', () => {
  describe('createStockOrderSchema', () => {
    it('should accept valid stockOrder payload', () => {
      const result = createStockOrderSchema.safeParse({
        body: { order_id: 'Sample', store_name: 'Sample', item_name: 'Sample', quantity: 'Sample', item_price: 'Sample', order_status: 'Sample', payment_method: 'Sample', reorder_level: 'Sample', expiry_date: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createStockOrderSchema, {
        body: { store_name: 'Sample' },
      });
    });
  });

  describe('updateStockOrderSchema', () => {
    it('should parse id from params', () => {
      const result = updateStockOrderSchema.safeParse({
        params: { id: '10' },
        body: { order_id: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStockOrderSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStockOrdersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStockOrdersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStockOrdersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
