import {
  getPermissionsSchema,
  updatePermissionsSchema,
} from '@application/validations/permission.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('permission.schema', () => {
  describe('getPermissionsSchema', () => {
    it('should parse role_id from query', () => {
      const result = getPermissionsSchema.safeParse({ query: { role_id: '2' } });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query.role_id).toBe(2);
      }
    });

    it('should reject invalid role_id', () => {
      expectInvalid(getPermissionsSchema, { query: { role_id: 'abc' } });
    });
  });

  describe('updatePermissionsSchema', () => {
    it('should accept permissions update payload', () => {
      expectValid(updatePermissionsSchema, {
        body: {
          role_id: 1,
          permissions: [{ menu_id: 1, view: true, add: false }],
        },
      });
    });
  });
});
