
import {
  createCentralVendorSchema,
  updateCentralVendorSchema,
  listCentralVendorsSchema,
} from '@application/validations/central-vendor.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('central-vendor.schema', () => {
  describe('createCentralVendorSchema', () => {
    it('should accept valid centralVendor payload', () => {
      const result = createCentralVendorSchema.safeParse({
        body: { vendor_name: 'Sample', vendor_id: 'Sample', contact_person: 'Sample', email: 'Sample', phone: 'Sample', gst_number: 'Sample', bank_account: 'Sample', address: 'Sample', compliance_document: 'Sample', contract_reference: 'Sample', sku_mapping: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createCentralVendorSchema, {
        body: { vendor_id: 'Sample' },
      });
    });
  });

  describe('updateCentralVendorSchema', () => {
    it('should parse id from params', () => {
      const result = updateCentralVendorSchema.safeParse({
        params: { id: '10' },
        body: { vendor_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateCentralVendorSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listCentralVendorsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listCentralVendorsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listCentralVendorsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
