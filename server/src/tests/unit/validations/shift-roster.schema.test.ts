
import {
  createShiftRosterSchema,
  updateShiftRosterSchema,
  listShiftRostersSchema,
} from '@application/validations/shift-roster.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('shift-roster.schema', () => {
  describe('createShiftRosterSchema', () => {
    it('should accept valid shiftRoster payload', () => {
      const result = createShiftRosterSchema.safeParse({
        body: { staff_name: 'Sample', shift_day: 'Sample', shift_date: 'Sample', start_time: 'Sample', end_time: 'Sample', store_name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createShiftRosterSchema, {
        body: { shift_day: 'Sample' },
      });
    });
  });

  describe('updateShiftRosterSchema', () => {
    it('should parse id from params', () => {
      const result = updateShiftRosterSchema.safeParse({
        params: { id: '10' },
        body: { staff_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateShiftRosterSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listShiftRostersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listShiftRostersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listShiftRostersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
