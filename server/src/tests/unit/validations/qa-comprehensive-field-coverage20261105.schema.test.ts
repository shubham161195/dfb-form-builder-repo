
import {
  createQaComprehensiveFieldCoverage20261105Schema,
  updateQaComprehensiveFieldCoverage20261105Schema,
  listQaComprehensiveFieldCoverage20261105sSchema,
} from '@application/validations/qa-comprehensive-field-coverage20261105.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('qa-comprehensive-field-coverage20261105.schema', () => {
  describe('createQaComprehensiveFieldCoverage20261105Schema', () => {
    it('should accept valid qaComprehensiveFieldCoverage20261105 payload', () => {
      const result = createQaComprehensiveFieldCoverage20261105Schema.safeParse({
        // ***** Start Form Builder Testing_5_11 *****
        body: { state: '1', district: '1', city: '1', full_name: 'Sample', contact_method: 'Email', file_upload: 'Sample', theme_color: 'Sample', start_date: 'Sample', appointment: 'Sample', email_address: 'sample@example.com', internal_token: 'Sample', billing_month: 'Sample', age: '1', account_password: 'Sample', satisfaction: '1', search_term: 'Sample', telephone: 'Sample', preferred_time: 'Sample', website: 'Sample', reporting_week: 'Sample', interests: 'Sample' },
        // **** End Form Builder Testing_5_11 ****
      });
      expect(result.success).toBe(true);

    });

    // ***** Start Form Builder Testing_5_11 *****
    it('should treat an empty optional email address as null', () => {
      const result = createQaComprehensiveFieldCoverage20261105Schema.safeParse({
        body: { state: '1', district: '1', city: '1', full_name: 'Sample', contact_method: 'Email', email_address: '' },
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.email_address).toBeNull();
      }
    });
    // **** End Form Builder Testing_5_11 ****

    it('should reject missing required fields', () => {
      expectInvalid(createQaComprehensiveFieldCoverage20261105Schema, {
        body: { district: 'Sample' },
      });
    });
  });

  describe('updateQaComprehensiveFieldCoverage20261105Schema', () => {
    it('should parse id from params', () => {
      const result = updateQaComprehensiveFieldCoverage20261105Schema.safeParse({
        params: { id: '10' },
        // ***** Start Form Builder Testing_5_11 *****
        body: { state: '1' },
        // **** End Form Builder Testing_5_11 ****
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateQaComprehensiveFieldCoverage20261105Schema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listQaComprehensiveFieldCoverage20261105sSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listQaComprehensiveFieldCoverage20261105sSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listQaComprehensiveFieldCoverage20261105sSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
