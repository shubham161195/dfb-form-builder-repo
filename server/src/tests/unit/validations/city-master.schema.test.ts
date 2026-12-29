
import {
  createCitySchema,
  updateCitySchema,
  listCitiesSchema,
} from '@application/validations/city-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('city-master.schema', () => {
  describe('createCitySchema', () => {
    it('should accept valid city payload', () => {
      const result = createCitySchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createCitySchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateCitySchema', () => {
    it('should parse id from params', () => {
      const result = updateCitySchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateCitySchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listCitiesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listCitiesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listCitiesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
