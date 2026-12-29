
import {
  createStateSchema,
  updateStateSchema,
  listStatesSchema,
} from '@application/validations/state-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('state-master.schema', () => {
  describe('createStateSchema', () => {
    it('should accept valid state payload', () => {
      const result = createStateSchema.safeParse({
        body: { state_name: 'Sample', state_code: 's001', gst_state_code: 's001' },
      });
      expect(result.success).toBe(true);

      if (result.success) {
        const codeField = Object.keys(result.data.body).find((key) => key.includes('code'));
        if (codeField) {
          expect(result.data.body[codeField as keyof typeof result.data.body]).toBe('S001');
        }
      }

    });

    it('should reject missing required fields', () => {
      expectInvalid(createStateSchema, {
        body: { state_code: 's001' },
      });
    });
  });

  describe('updateStateSchema', () => {
    it('should parse id from params', () => {
      const result = updateStateSchema.safeParse({
        params: { id: '10' },
        body: { state_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStateSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStatesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStatesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStatesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
