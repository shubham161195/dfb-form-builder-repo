import { createMenuSchema, listMenusSchema } from '@application/validations/menu.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('menu.schema', () => {
  describe('createMenuSchema', () => {
    it('should accept valid menu payload', () => {
      expectValid(createMenuSchema, {
        body: { name: 'Dashboard', route: '/dashboard' },
      });
    });

    it('should reject missing route', () => {
      expectInvalid(createMenuSchema, {
        body: { name: 'Dashboard' },
      });
    });
  });

  describe('listMenusSchema', () => {
    it('should accept empty query', () => {
      expectValid(listMenusSchema, { query: {} });
    });
  });
});
