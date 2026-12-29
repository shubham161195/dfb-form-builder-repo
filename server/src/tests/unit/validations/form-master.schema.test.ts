
import { getFormSchema } from '@application/validations/form-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('form-master.schema', () => {
  describe('getFormSchema', () => {
    it('should accept a valid form name', () => {
      expectValid(getFormSchema, { query: { formaction: 'state-form' } });
    });

    it('should accept a form name with a .json suffix', () => {
      expectValid(getFormSchema, { query: { formaction: 'state-form.json' } });
    });

    it('should reject an empty form name', () => {
      expectInvalid(getFormSchema, { query: { formaction: '' } });
    });

    it('should reject a missing form name', () => {
      expectInvalid(getFormSchema, { query: {} });
    });

    it('should reject a path-traversal form name', () => {
      expectInvalid(getFormSchema, { query: { formaction: '../../secret' } });
    });

    it('should reject a form name with illegal characters', () => {
      expectInvalid(getFormSchema, { query: { formaction: 'state form!' } });
    });
  });
});
