import { Response } from 'express';

import branchMasterController from '@controllers/branch-master.controller';
import branchMasterService from '@services/branch-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/branch-master.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = branchMasterService as jest.Mocked<typeof branchMasterService>;

const extendedFieldsBody = {
  pin: '560001',
  lat: 12.97,
  long: 77.59,
  ro_type_id: 1,
  ro_ownership_type_id: 2,
  menu_card_id: 3,
  account_name: 'Test Account',
  account_number: '1234567890',
  ifsc: 'HDFC0001234',
  upi_id: 'test@upi',
};

const mockBranchRecord = {
  id: 1,
  branchName: 'Main',
  branchCode: 'M001',
  address: null,
  contactNo: null,
  stateId: 1,
  districtId: 2,
  cityId: 3,
  parentId: null,
  pin: extendedFieldsBody.pin,
  lat: extendedFieldsBody.lat,
  long: extendedFieldsBody.long,
  roTypeId: extendedFieldsBody.ro_type_id,
  roOwnershipTypeId: extendedFieldsBody.ro_ownership_type_id,
  menuCardId: extendedFieldsBody.menu_card_id,
  accountName: extendedFieldsBody.account_name,
  accountNumber: extendedFieldsBody.account_number,
  ifsc: extendedFieldsBody.ifsc,
  upiId: extendedFieldsBody.upi_id,
  status: 'ACTIVE',
  recordApprovalStatus: 'APPROVED',
  pendingRequestId: null,
} as never;

describe('BranchMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated branches', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
        pendingByEntityId: new Map(),
        pendingCreates: [],
      } as any);

      await branchMasterController.findAll(
        mockRequest({
          query: { page: '1', limit: '10' },
          user: { userId: 1, email: 'admin@example.com', role: 'super_admin' },
        }) as any,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({ userId: 1, role: 'super_admin' })
      );
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('passes the read actor and maps access failures to not found', async () => {
      mockedService.findById.mockRejectedValue(new Error('Branch with id 9 not found'));

      await branchMasterController.findById(
        mockRequest({
          params: { id: '9' },
          user: { userId: 2, email: 'user@example.com', role: 'user' },
        }) as any,
        res as Response
      );

      expect(mockedService.findById).toHaveBeenCalledWith(
        9,
        expect.objectContaining({ userId: 2, role: 'user' })
      );
      expect(res.sendNotFound).toHaveBeenCalledWith('Branch with id 9 not found');
      expect(res.sendServerError).not.toHaveBeenCalled();
    });
  });

  describe('findMenuCardForLoggedInUser', () => {
    const mockMenuCardRecord = {
      id: 3,
      name: 'Default Menu',
      menuCard: { items: [] },
      status: 'ACTIVE',
      recordApprovalStatus: 'APPROVED',
      pendingRequestId: null,
    } as never;

    it('returns the menu card for the logged-in user branch', async () => {
      mockedService.findMenuCardForLoggedInUser.mockResolvedValue(mockMenuCardRecord);

      await branchMasterController.findMenuCardForLoggedInUser(
        mockRequest({
          user: { userId: 2, email: 'user@example.com', role: 'user' },
        }) as any,
        res as Response
      );

      expect(mockedService.findMenuCardForLoggedInUser).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ userId: 2, role: 'user' })
      );
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('maps missing branch assignment to not found', async () => {
      mockedService.findMenuCardForLoggedInUser.mockRejectedValue(
        new Error('No branch assigned to user')
      );

      await branchMasterController.findMenuCardForLoggedInUser(
        mockRequest({
          user: { userId: 2, email: 'user@example.com', role: 'user' },
        }) as any,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalledWith('No branch assigned to user');
    });
  });

  describe('create', () => {
    it('should return conflict when branch code exists', async () => {
      mockedService.isBranchCodeExists.mockResolvedValue(true);

      await branchMasterController.create(
        mockRequest({
          body: {
            branch_name: 'Main',
            branch_code: 'M001',
            state_id: 1,
            district_id: 2,
            city_id: 3,
          },
          user: { userId: 1 },
        }) as any,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
    });

    it('should return bad request when RO type is not found', async () => {
      mockedService.isBranchCodeExists.mockResolvedValue(false);
      mockedService.create.mockRejectedValue(new Error('RO type with id 5 not found'));

      await branchMasterController.create(
        mockRequest({
          body: {
            branch_name: 'Main',
            branch_code: 'M001',
            state_id: 1,
            district_id: 2,
            city_id: 3,
            ro_type_id: 5,
          },
          user: { userId: 1 },
        }) as any,
        res as Response
      );

      expect(res.sendBadRequest).toHaveBeenCalledWith('RO type with id 5 not found');
    });

    it('passes extended fields to the service', async () => {
      mockedService.isBranchCodeExists.mockResolvedValue(false);
      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockBranchRecord } as never);

      await branchMasterController.create(
        mockRequest({
          body: {
            branch_name: 'Main',
            branch_code: 'm001',
            state_id: 1,
            district_id: 2,
            city_id: 3,
            ...extendedFieldsBody,
          },
          user: { userId: 1 },
        }) as any,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalledWith(
        expect.objectContaining(extendedFieldsBody),
        expect.any(Object)
      );
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('passes extended fields to the service', async () => {
      mockedService.update.mockResolvedValue({ kind: 'applied', data: mockBranchRecord } as never);

      await branchMasterController.update(
        mockRequest({
          params: { id: '1' },
          body: {
            branch_name: 'Main',
            contact_no: '9876543210',
            ...extendedFieldsBody,
          },
          user: { userId: 1 },
        }) as any,
        res as Response
      );

      expect(mockedService.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining(extendedFieldsBody),
        expect.any(Object)
      );
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });
});
