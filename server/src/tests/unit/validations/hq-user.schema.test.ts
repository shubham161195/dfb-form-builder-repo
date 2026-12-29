
import {
  createHqUserSchema,
  updateHqUserSchema,
  listHqUsersSchema,
} from '@application/validations/hq-user.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('hq-user.schema', () => {
  describe('createHqUserSchema', () => {
    it('should accept valid hqUser payload', () => {
      const result = createHqUserSchema.safeParse({
        body: { full_name: 'Sample', email: 'Sample', phone: 'Sample', role_name: 'Sample', region: 'Sample', store_name: 'Sample', audit_notes: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createHqUserSchema, {
        body: { email: 'Sample' },
      });
    });
  });

  describe('updateHqUserSchema', () => {
    it('should parse id from params', () => {
      const result = updateHqUserSchema.safeParse({
        params: { id: '10' },
        body: { full_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateHqUserSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listHqUsersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listHqUsersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listHqUsersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
