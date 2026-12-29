
import {
  createRoOwnershipTypeSchema,
  updateRoOwnershipTypeSchema,
  listRoOwnershipTypesSchema,
} from '@application/validations/ro-ownership-type.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('ro-ownership-type.schema', () => {
  describe('createRoOwnershipTypeSchema', () => {
    it('should accept valid ro_ownership-type payload', () => {
      const result = createRoOwnershipTypeSchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createRoOwnershipTypeSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateRoOwnershipTypeSchema', () => {
    it('should parse id from params', () => {
      const result = updateRoOwnershipTypeSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateRoOwnershipTypeSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listRoOwnershipTypesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listRoOwnershipTypesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listRoOwnershipTypesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
