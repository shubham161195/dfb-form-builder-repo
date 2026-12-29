import { createRoleSchema, getRoleByIdSchema } from '@application/validations/role.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('role.schema', () => {
  describe('createRoleSchema', () => {
    it('should accept valid role payload', () => {
      expectValid(createRoleSchema, {
        body: { name: 'Admin', description: 'Administrator role' },
      });
    });

    it('should reject empty role name', () => {
      expectInvalid(createRoleSchema, {
        body: { name: '' },
      });
    });
  });

  describe('getRoleByIdSchema', () => {
    it('should parse role id from params', () => {
      const result = getRoleByIdSchema.safeParse({ params: { id: '3' } });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(3);
      }
    });
  });
});
