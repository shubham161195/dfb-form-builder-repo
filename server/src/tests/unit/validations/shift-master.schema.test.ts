
import {
  createShiftMasterSchema,
  updateShiftMasterSchema,
  listShiftMastersSchema,
} from '@application/validations/shift-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('shift-master.schema', () => {
  describe('createShiftMasterSchema', () => {
    it('should accept valid shift_master payload', () => {
      const result = createShiftMasterSchema.safeParse({
        body: { name: 'Sample', star_time: 'Sample', end_time: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createShiftMasterSchema, {
        body: { star_time: 'Sample' },
      });
    });
  });

  describe('updateShiftMasterSchema', () => {
    it('should parse id from params', () => {
      const result = updateShiftMasterSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateShiftMasterSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listShiftMastersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listShiftMastersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listShiftMastersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
