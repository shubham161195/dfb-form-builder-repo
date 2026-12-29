import {
  listFilesSchema,
  fileIdParamSchema,
  updateFileSchema,
} from '@application/validations/file-upload.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('file-upload.schema', () => {
  describe('listFilesSchema', () => {
    it('should accept valid list query', () => {
      expectValid(listFilesSchema, {
        query: { page: '1', limit: '20', category: 'documents' },
      });
    });

    it('should reject invalid category', () => {
      expectInvalid(listFilesSchema, {
        query: { category: 'invalid-category' },
      });
    });
  });

  describe('fileIdParamSchema', () => {
    it('should accept numeric file id', () => {
      expectValid(fileIdParamSchema, { params: { id: '42' } });
    });

    it('should reject non-numeric file id', () => {
      expectInvalid(fileIdParamSchema, { params: { id: 'abc' } });
    });
  });

  describe('updateFileSchema', () => {
    it('should accept metadata update', () => {
      expectValid(updateFileSchema, {
        params: { id: '1' },
        body: { description: 'Updated file', status: 'active' },
      });
    });
  });
});
