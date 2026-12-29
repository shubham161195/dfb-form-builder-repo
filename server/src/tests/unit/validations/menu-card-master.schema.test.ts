
import {
  createMenuCardSchema,
  updateMenuCardSchema,
  listMenuCardsSchema,
} from '@application/validations/menu-card-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('menu-card-master.schema', () => {
  describe('createMenuCardSchema', () => {
    it('should accept valid menu-card payload', () => {
      const result = createMenuCardSchema.safeParse({
        body: { name: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createMenuCardSchema, {
        body: { name: '' },
      });
    });
  });

  describe('updateMenuCardSchema', () => {
    it('should parse id from params', () => {
      const result = updateMenuCardSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateMenuCardSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listMenuCardsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listMenuCardsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listMenuCardsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
