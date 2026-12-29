
import {
  createStoreClusterSchema,
  updateStoreClusterSchema,
  listStoreClustersSchema,
} from '@application/validations/store-cluster.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('store-cluster.schema', () => {
  describe('createStoreClusterSchema', () => {
    it('should accept valid storeCluster payload', () => {
      const result = createStoreClusterSchema.safeParse({
        body: { cluster_name: 'Sample', cluster_id: 'Sample', store_name: 'Sample', pricing_group: 'Sample', menu_mapping: 'Sample', cluster_state: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createStoreClusterSchema, {
        body: { cluster_id: 'Sample' },
      });
    });
  });

  describe('updateStoreClusterSchema', () => {
    it('should parse id from params', () => {
      const result = updateStoreClusterSchema.safeParse({
        params: { id: '10' },
        body: { cluster_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateStoreClusterSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listStoreClustersSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listStoreClustersSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listStoreClustersSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
