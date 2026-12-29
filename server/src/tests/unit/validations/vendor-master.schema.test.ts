import {
  createVendorMasterSchema,
  updateVendorMasterSchema,
  listVendorMastersSchema,
  listVendorAssignmentsSchema,
  listVendorAssignmentActiveSchema,
  assignVendorMasterSchema,
} from '@application/validations/vendor-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('vendor-master.schema', () => {
  describe('createVendorMasterSchema', () => {
    it('should accept valid vendor_master payload', () => {
      const result = createVendorMasterSchema.safeParse({
        body: { name: 'Sample', phone1: '9876543210', phone2: '9876543210', email: 'vendor@example.com', addess: 'Sample', Note: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should accept 10-digit phone numbers that exceed INT4 range', () => {
      const result = createVendorMasterSchema.safeParse({
        body: {
          name: 'Sample',
          phone1: 9999999999,
          phone2: '9999999999',
          email: 'vendor@example.com',
          addess: 'Sample',
          Note: 'Sample',
        },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.phone1).toBe('9999999999');
        expect(result.data.body.phone2).toBe('9999999999');
      }
    });

    it('should reject missing required fields', () => {
      expectInvalid(createVendorMasterSchema, {
        body: { phone1: 'Sample' },
      });
    });
  });

  describe('updateVendorMasterSchema', () => {
    it('should parse id from params', () => {
      const result = updateVendorMasterSchema.safeParse({
        params: { id: '10' },
        body: { name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateVendorMasterSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listVendorMastersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listVendorMastersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listVendorMastersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });

  describe('assignVendorMasterSchema', () => {
    it('should accept sku and material arrays', () => {
      expectValid(assignVendorMasterSchema, {
        body: {
          sku: [{ vendor_id: 1, sku_id: 2 }],
          material: [{ vendor_id: 1, material_id: 3 }],
        },
      });
    });

    it('should accept sku-only payload', () => {
      expectValid(assignVendorMasterSchema, {
        body: { sku: [{ vendor_id: 1, sku_id: 2 }] },
      });
    });

    it('should reject when both arrays are empty', () => {
      expectInvalid(assignVendorMasterSchema, {
        body: { sku: [], material: [] },
      });
    });

    it('should reject missing both arrays', () => {
      expectInvalid(assignVendorMasterSchema, {
        body: {},
      });
    });
  });

  describe('listVendorAssignmentsSchema', () => {
    it('should accept pagination and filters', () => {
      expectValid(listVendorAssignmentsSchema, {
        query: { page: '1', limit: '10', vendor_id: '1' },
      });
    });
  });

  describe('listVendorAssignmentActiveSchema', () => {
    it('should require vendor_id', () => {
      expectValid(listVendorAssignmentActiveSchema, {
        query: { vendor_id: '1' },
      });
      expectInvalid(listVendorAssignmentActiveSchema, {
        query: {},
      });
    });
  });
});
