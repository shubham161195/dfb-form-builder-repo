
import {
  createDistrictSchema,
  updateDistrictSchema,
  listDistrictsSchema,
} from '@application/validations/district-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('district-master.schema', () => {
  describe('createDistrictSchema', () => {
    it('should accept valid district payload', () => {
      const result = createDistrictSchema.safeParse({
        body: { district_name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createDistrictSchema, {
        body: { district_name: '' },
      });
    });
  });

  describe('updateDistrictSchema', () => {
    it('should parse id from params', () => {
      const result = updateDistrictSchema.safeParse({
        params: { id: '10' },
        body: { district_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateDistrictSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listDistrictsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listDistrictsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listDistrictsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
