
import {
  createOpsReportSchema,
  updateOpsReportSchema,
  listOpsReportsSchema,
} from '@application/validations/ops-report.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('ops-report.schema', () => {
  describe('createOpsReportSchema', () => {
    it('should accept valid opsReport payload', () => {
      const result = createOpsReportSchema.safeParse({
        body: { report_name: 'Sample', store_name: 'Sample', period: 'Sample', prepared_by: 'Sample', summary: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createOpsReportSchema, {
        body: { store_name: 'Sample' },
      });
    });
  });

  describe('updateOpsReportSchema', () => {
    it('should parse id from params', () => {
      const result = updateOpsReportSchema.safeParse({
        params: { id: '10' },
        body: { report_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateOpsReportSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listOpsReportsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listOpsReportsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listOpsReportsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
