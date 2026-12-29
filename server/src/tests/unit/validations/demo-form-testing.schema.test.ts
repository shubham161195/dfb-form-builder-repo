
import {
  createDemoFormTestingSchema,
  updateDemoFormTestingSchema,
  listDemoFormTestingsSchema,
} from '@application/validations/demo-form-testing.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('demo-form-testing.schema', () => {
  describe('createDemoFormTestingSchema', () => {
    it('should accept valid demoFormTesting payload', () => {
      const result = createDemoFormTestingSchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createDemoFormTestingSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateDemoFormTestingSchema', () => {
    it('should parse id from params', () => {
      const result = updateDemoFormTestingSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateDemoFormTestingSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listDemoFormTestingsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listDemoFormTestingsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listDemoFormTestingsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
