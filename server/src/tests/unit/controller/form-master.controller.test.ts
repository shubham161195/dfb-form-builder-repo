
jest.mock('@services/form-master.service', () => ({
  __esModule: true,
  default: {
    getFormJson: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import { Response } from 'express';

import formMasterController from '@controllers/form-master.controller';
import formMasterService from '@services/form-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = formMasterService as jest.Mocked<typeof formMasterService>;

describe('FormMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('getForm', () => {
    it('should return the form when it exists', async () => {
      const form = { formId: 'manage-state-form', fields: [] };
      mockedService.getFormJson.mockResolvedValue(form as never);

      await formMasterController.getForm(
        mockRequest({ query: { formaction: 'state-form' } }) as never,
        res as Response
      );

      expect(mockedService.getFormJson).toHaveBeenCalledWith('state-form');
      expect(res.sendSuccess).toHaveBeenCalledWith(form, 'Form fetched successfully');
    });

    it('should return not found when the form does not exist', async () => {
      mockedService.getFormJson.mockResolvedValue(null);

      await formMasterController.getForm(
        mockRequest({ query: { formaction: 'missing-form' } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.getFormJson.mockRejectedValue(new Error('storage error'));

      await formMasterController.getForm(
        mockRequest({ query: { formaction: 'state-form' } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('storage error');
    });
  });
});
