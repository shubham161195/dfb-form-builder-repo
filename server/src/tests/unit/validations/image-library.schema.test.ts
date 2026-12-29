
import {
  createImageLibrarySchema,
  updateImageLibrarySchema,
  listImageLibrariesSchema,
} from '@application/validations/image-library.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('image-library.schema', () => {
  describe('createImageLibrarySchema', () => {
    it('should accept valid image-library payload', () => {
      const result = createImageLibrarySchema.safeParse({
        body: {  },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createImageLibrarySchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateImageLibrarySchema', () => {
    it('should parse id from params', () => {
      const result = updateImageLibrarySchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateImageLibrarySchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listImageLibrariesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listImageLibrariesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listImageLibrariesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
