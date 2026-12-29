
import {
  createStoreMasterSchema,
  updateStoreMasterSchema,
  listStoreMastersSchema,
} from '@application/validations/store-master.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('store-master.schema', () => {
  describe('createStoreMasterSchema', () => {
    it('should accept valid storeMaster payload', () => {
      const result = createStoreMasterSchema.safeParse({
        body: { store_type: 'Sample', store_id: 'S-1', store_name: 'Sample', store_owner_name: 'Sample', bl_code: 's001', email: 'store@example.com', phone: 'Sample', time_zone: 'Sample', store_format: 'Sample', opening_time: 'Sample', closing_time: 'Sample', gst_number: 'Sample', fssai_number: 'Sample', fssai_document: 'Sample', pincode: 's001', state: 'Sample', district: 'Sample', city: 'Sample', address: 'Sample', pricing_group: 'Sample', loyalty_eligibility: 'Sample', central_supplier: 'Sample', local_inventory_list: 'Sample', deactivation_document: 'Sample' },
      });
      expect(result.success).toBe(true);

      if (result.success) {
        const codeField = Object.keys(result.data.body).find((key) => key.includes('code'));
        if (codeField) {
          expect(result.data.body[codeField as keyof typeof result.data.body]).toBe('S001');
        }
      }

    });

    it('should accept a location store key in place of the location name', () => {
      const result = createStoreMasterSchema.safeParse({
        body: { store_type: 'Sample', store_id: 'S-1', store_name: 'Sample', store_owner_name: 'Sample', bl_code: 's001', email: 'store@example.com', phone: 'Sample', time_zone: 'Sample', store_format: 'Sample', opening_time: 'Sample', closing_time: 'Sample', gst_number: 'Sample', fssai_number: 'Sample', fssai_document: 'Sample', pincode: 's001', state_id: 12, district_id: '7', city_id: 'city-620', country_id: '59', address: 'Sample', pricing_group: 'Sample', loyalty_eligibility: 'Sample', central_supplier: 'Sample', local_inventory_list: 'Sample', deactivation_document: 'Sample' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.state_id).toBe('12');
        expect(result.data.body.district_id).toBe('7');
        expect(result.data.body.city_id).toBe('city-620');
        expect(result.data.body.country_id).toBe('59');
      }
    });

    it('should reject missing required fields', () => {
      expectInvalid(createStoreMasterSchema, {
        body: { store_name: 'Sample' },
      });
    });
  });

  describe('updateStoreMasterSchema', () => {
    it('should parse id from params', () => {
      const result = updateStoreMasterSchema.safeParse({
        params: { id: '10' },
        body: { store_type: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStoreMasterSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStoreMastersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStoreMastersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStoreMastersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
