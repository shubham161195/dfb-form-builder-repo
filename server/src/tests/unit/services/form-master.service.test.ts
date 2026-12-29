
import { Readable } from 'stream';

const mockStorage = {
  exists: jest.fn(),
  download: jest.fn(),
};

jest.mock('@config/storage', () => ({
  getStorageProvider: () => mockStorage,
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import formMasterService from '@services/form-master.service';

const asStream = (text: string): Readable => Readable.from([Buffer.from(text)]);

describe('FormMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getFormJson', () => {
    it('returns the parsed form when it exists (stream body)', async () => {
      const form = { formId: 'manage-state-form', fields: [] };
      mockStorage.exists.mockResolvedValue(true);
      mockStorage.download.mockResolvedValue({ body: asStream(JSON.stringify(form)) });

      const result = await formMasterService.getFormJson('state-form');

      expect(mockStorage.exists).toHaveBeenCalledWith('forms/state-form.json');
      expect(result).toEqual(form);
    });

    it('accepts a name with a .json suffix', async () => {
      const form = { formId: 'manage-state-form' };
      mockStorage.exists.mockResolvedValue(true);
      mockStorage.download.mockResolvedValue({ body: Buffer.from(JSON.stringify(form)) });

      const result = await formMasterService.getFormJson('state-form.json');

      expect(mockStorage.exists).toHaveBeenCalledWith('forms/state-form.json');
      expect(result).toEqual(form);
    });

    it('returns null when the form does not exist', async () => {
      mockStorage.exists.mockResolvedValue(false);

      const result = await formMasterService.getFormJson('missing-form');

      expect(result).toBeNull();
      expect(mockStorage.download).not.toHaveBeenCalled();
    });

    it('returns null for an unsafe / invalid form name (no storage call)', async () => {
      const result = await formMasterService.getFormJson('../../secret');

      expect(result).toBeNull();
      expect(mockStorage.exists).not.toHaveBeenCalled();
    });
  });
});
