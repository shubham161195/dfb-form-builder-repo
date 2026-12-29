import { createUserSchema, listUsersSchema } from '@application/validations/user.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('user.schema', () => {
  describe('createUserSchema', () => {
    it('should accept valid user payload', () => {
      expectValid(createUserSchema, {
        body: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
        },
      });
    });

    it('should reject invalid email', () => {
      expectInvalid(createUserSchema, {
        body: {
          name: 'Test User',
          email: 'bad-email',
          password: 'password123',
        },
      });
    });

    it('should accept optional mobile_no2, remarks, and photo_id', () => {
      expectValid(createUserSchema, {
        body: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          mobile_no2: '9876543210',
          remarks: 'VIP customer',
          photo_id: 42,
        },
      });
    });

    it('should reject non-positive photo_id', () => {
      expectInvalid(createUserSchema, {
        body: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          photo_id: 0,
        },
      });
    });
  });

  describe('listUsersSchema', () => {
    it('should accept pagination query', () => {
      expectValid(listUsersSchema, { query: { page: '1', limit: '10' } });
    });
  });
});
