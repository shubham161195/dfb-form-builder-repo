
import {
  createStoreDeviceSchema,
  updateStoreDeviceSchema,
  listStoreDevicesSchema,
} from '@application/validations/store-device.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('store-device.schema', () => {
  describe('createStoreDeviceSchema', () => {
    it('should accept valid storeDevice payload', () => {
      const result = createStoreDeviceSchema.safeParse({
        body: { device_type: 'Sample', device_id: 'Sample', serial_number: 'Sample', model_name: 'Sample', device_status: 'Sample', store_name: 'Sample', install_date: 'Sample', warranty_until: 'Sample', ownership: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createStoreDeviceSchema, {
        body: { device_id: 'Sample' },
      });
    });
  });

  describe('updateStoreDeviceSchema', () => {
    it('should parse id from params', () => {
      const result = updateStoreDeviceSchema.safeParse({
        params: { id: '10' },
        body: { device_type: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStoreDeviceSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStoreDevicesSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStoreDevicesSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStoreDevicesSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
