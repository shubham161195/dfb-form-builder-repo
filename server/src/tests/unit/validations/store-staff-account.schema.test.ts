
import {
  createStoreStaffAccountSchema,
  updateStoreStaffAccountSchema,
  listStoreStaffAccountsSchema,
} from '@application/validations/store-staff-account.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('store-staff-account.schema', () => {
  describe('createStoreStaffAccountSchema', () => {
    it('should accept valid storeStaffAccount payload', () => {
      const result = createStoreStaffAccountSchema.safeParse({
        body: { staff_name: 'Sample', user_id: 'Sample', role_name: 'Sample', store_name: 'Sample', phone: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createStoreStaffAccountSchema, {
        body: { user_id: 'Sample' },
      });
    });
  });

  describe('updateStoreStaffAccountSchema', () => {
    it('should parse id from params', () => {
      const result = updateStoreStaffAccountSchema.safeParse({
        params: { id: '10' },
        body: { staff_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStoreStaffAccountSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStoreStaffAccountsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStoreStaffAccountsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStoreStaffAccountsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
