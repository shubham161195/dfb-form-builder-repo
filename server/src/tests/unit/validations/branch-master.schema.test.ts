import {
  createBranchSchema,
  updateBranchSchema,
  listBranchesSchema,
  assignBranchVendorSchema,
  listBranchVendorAssignmentsSchema,
} from '@application/validations/branch-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

const validLocation = { state_id: 1, district_id: 2, city_id: 3 };

describe('branch-master.schema', () => {
  describe('createBranchSchema', () => {
    it('should accept valid branch payload with location ids', () => {
      expectValid(createBranchSchema, {
        body: {
          branch_name: 'Main Branch',
          branch_code: 'MB001',
          ...validLocation,
          contact_no: '9876543210',
        },
      });
    });

    it('should reject create without location ids', () => {
      expectInvalid(createBranchSchema, {
        body: { branch_name: 'Main Branch', branch_code: 'MB001' },
      });
    });

    it('should reject contact_no longer than 20', () => {
      expectInvalid(createBranchSchema, {
        body: {
          branch_name: 'Main Branch',
          branch_code: 'MB001',
          ...validLocation,
          contact_no: '123456789012345678901',
        },
      });
    });
  });

  describe('updateBranchSchema', () => {
    it('should reject update when only one location field is sent', () => {
      expectInvalid(updateBranchSchema, {
        params: { id: '1' },
        body: { state_id: 1 },
      });
    });

    it('should accept update with full location trio', () => {
      expectValid(updateBranchSchema, {
        params: { id: '1' },
        body: { ...validLocation },
      });
    });
  });

  describe('listBranchesSchema', () => {
    it('should accept geo filter query params', () => {
      expectValid(listBranchesSchema, {
        query: { page: '1', limit: '10', state_id: '1', district_id: '2', city_id: '3' },
      });
    });
  });

  describe('extended branch fields', () => {
    const base = {
      branch_name: 'Main Branch',
      branch_code: 'MB001',
      ...validLocation,
    };

    it('accepts valid extended optional fields on create', () => {
      expectValid(createBranchSchema, {
        body: {
          ...base,
          pin: '411001',
          lat: 18.5204,
          long: 73.8567,
          ro_type_id: 1,
          ro_ownership_type_id: 2,
          menu_card_id: 3,
          account_name: 'Acme Cafe',
          account_number: '1234567890',
          ifsc: 'HDFC0001234',
          upi_id: 'acme@hdfc',
        },
      });
    });

    it('rejects invalid pin', () => {
      expectInvalid(createBranchSchema, { body: { ...base, pin: '4110' } });
    });

    it('rejects invalid ifsc', () => {
      expectInvalid(createBranchSchema, { body: { ...base, ifsc: 'bad' } });
    });

    it('rejects lat out of range', () => {
      expectInvalid(createBranchSchema, { body: { ...base, lat: 91 } });
    });

    it('rejects invalid upi_id', () => {
      expectInvalid(createBranchSchema, { body: { ...base, upi_id: 'not-an-upi' } });
    });

    it('accepts extended fields alone on update', () => {
      expectValid(updateBranchSchema, {
        params: { id: '1' },
        body: { pin: '411001', ifsc: 'HDFC0001234' },
      });
    });

    it('accepts empty string lat/long/ro_type_id on create as null', () => {
      const payload = {
        body: {
          ...base,
          lat: '',
          long: '',
          ro_type_id: '',
        },
      };
      expectValid(createBranchSchema, payload);
      const result = createBranchSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.lat).toBeNull();
        expect(result.data.body.long).toBeNull();
        expect(result.data.body.ro_type_id).toBeNull();
      }
    });

    it('does not coerce empty lat to 0', () => {
      const result = createBranchSchema.safeParse({ body: { ...base, lat: '' } });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.lat).not.toBe(0);
        expect(result.data.body.lat).toBeNull();
      }
    });
  });

  describe('assignBranchVendorSchema', () => {
    it('accepts vendor_sku and vendor_material pairs', () => {
      const result = assignBranchVendorSchema.safeParse({
        body: {
          vendor_sku: [{ branch_id: 1, vendor_sku_id: 2 }],
          vendor_material: [{ branch_id: 1, vendor_material_id: 3 }],
        },
      });
      expect(result.success).toBe(true);
    });

    it('rejects empty arrays', () => {
      const result = assignBranchVendorSchema.safeParse({
        body: { vendor_sku: [], vendor_material: [] },
      });
      expect(result.success).toBe(false);
    });
  });

  describe('listBranchVendorAssignmentsSchema', () => {
    it('accepts optional filters', () => {
      const result = listBranchVendorAssignmentsSchema.safeParse({
        query: { page: '1', limit: '10', branch_id: '1' },
      });
      expect(result.success).toBe(true);
    });
  });
});
