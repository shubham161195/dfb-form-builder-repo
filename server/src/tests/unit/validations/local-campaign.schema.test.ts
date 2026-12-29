
import {
  createLocalCampaignSchema,
  updateLocalCampaignSchema,
  listLocalCampaignsSchema,
} from '@application/validations/local-campaign.schema';
import { expectInvalid, expectValid } from '../../helpers/validation-test.helpers';

describe('local-campaign.schema', () => {
  describe('createLocalCampaignSchema', () => {
    it('should accept valid localCampaign payload', () => {
      const result = createLocalCampaignSchema.safeParse({
        body: { offer_name: 'Sample', offer_type: 'Sample', store_name: 'Sample', start_date: 'Sample', end_date: 'Sample' },
      });
      expect(result.success).toBe(true);

    });

    it('should reject missing required fields', () => {
      expectInvalid(createLocalCampaignSchema, {
        body: { offer_type: 'Sample' },
      });
    });
  });

  describe('updateLocalCampaignSchema', () => {
    it('should parse id from params', () => {
      const result = updateLocalCampaignSchema.safeParse({
        params: { id: '10' },
        body: { offer_name: 'Updated' },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.params.id).toBe(10);
      }
    });

    it('should reject invalid id', () => {
      expectInvalid(updateLocalCampaignSchema, {
        params: { id: 'abc' },
        body: {},
      });
    });
  });

  describe('listLocalCampaignsSchema', () => {
    it('should accept empty query with defaults', () => {
      expectValid(listLocalCampaignsSchema, { query: {} });
    });

    it('should accept valid pagination query', () => {
      expectValid(listLocalCampaignsSchema, {
        query: { page: '1', limit: '10' },
      });
    });
  });
});
