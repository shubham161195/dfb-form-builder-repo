
import {
  createBosStoreSchema,
  updateBosStoreSchema,
  listBosStoresSchema,
} from '@application/validations/bos-store.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('bos-store.schema', () => {
  describe('createBosStoreSchema', () => {
    it('should accept valid bosStore payload', () => {
      const result = createBosStoreSchema.safeParse({
        body: { store_name: 'Sample', store_id: 'Sample', delivery_enabled: 'Sample', kiosk_enabled: 'Sample', staff_count: 'Sample', local_vendor: 'Sample', stock_alert: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createBosStoreSchema, {
        body: { store_id: 'Sample' },
      });
    });
  });

  describe('updateBosStoreSchema', () => {
    it('should parse id from params', () => {
      const result = updateBosStoreSchema.safeParse({
        params: { id: '10' },
        body: { store_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateBosStoreSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listBosStoresSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listBosStoresSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listBosStoresSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
