
import {
  createCafeRecipeSchema,
  updateCafeRecipeSchema,
  listCafeRecipesSchema,
} from '@application/validations/cafe-recipe.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('cafe-recipe.schema', () => {
  describe('createCafeRecipeSchema', () => {
    it('should accept valid cafeRecipe payload', () => {
      const result = createCafeRecipeSchema.safeParse({
        body: { recipe_name: 'Sample', recipe_id: 'Sample', sku_name: 'Sample', details: 'Sample', preparation_steps: 'Sample', ingredient_name: 'Sample', quantity: 'Sample', unit: 'Sample', compliance_certificate: 'Sample', version_no: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createCafeRecipeSchema, {
        body: { recipe_id: 'Sample' },
      });
    });
  });

  describe('updateCafeRecipeSchema', () => {
    it('should parse id from params', () => {
      const result = updateCafeRecipeSchema.safeParse({
        params: { id: '10' },
        body: { recipe_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateCafeRecipeSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listCafeRecipesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listCafeRecipesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listCafeRecipesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
