import { loginSchema, changePasswordSchema } from '@application/validations/auth.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('auth.schema', () => {
  describe('loginSchema', () => {
    it('should accept valid login payload', () => {
      expectValid(loginSchema, {
        body: { email: 'User@Example.com', password: 'secret' },
      });
    });

    it('should reject invalid email', () => {
      expectInvalid(loginSchema, {
        body: { email: 'not-an-email', password: 'secret' },
      });
    });

    it('should reject missing password', () => {
      expectInvalid(loginSchema, {
        body: { email: 'user@example.com' },
      });
    });
  });

  describe('changePasswordSchema', () => {
    it('should accept matching passwords', () => {
      expectValid(changePasswordSchema, {
        body: {
          current_password: 'OldPass1',
          new_password: 'NewPass1',
          confirm_password: 'NewPass1',
        },
      });
    });

    it('should reject mismatched passwords', () => {
      expectInvalid(changePasswordSchema, {
        body: {
          current_password: 'OldPass1',
          new_password: 'NewPass1',
          confirm_password: 'OtherPass1',
        },
      });
    });
  });
});
