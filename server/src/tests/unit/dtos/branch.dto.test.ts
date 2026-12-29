import type { BranchMaster } from '@prisma/client';
import { BranchResponseDTO } from '@application/dtos/branch.dto';

describe('BranchResponseDTO location fields', () => {
  it('maps Prisma camelCase location fields to snake_case API output', () => {
    const record = {
      id: 1,
      branchName: 'Main Branch',
      branchCode: 'MB001',
      address: '123 Main St',
      contactNo: '9876543210',
      stateId: 10,
      districtId: 20,
      cityId: 30,
      parentId: null,
      status: 'ACTIVE',
      recordApprovalStatus: 'APPROVED',
      pendingRequestId: null,
      createdAt: 1785153036,
      updatedAt: 1785153036,
    } as unknown as BranchMaster;

    const dto = BranchResponseDTO.fromModel(record);

    expect(dto.contact_no).toBe('9876543210');
    expect(dto.state_id).toBe(10);
    expect(dto.district_id).toBe(20);
    expect(dto.city_id).toBe(30);
  });

  it('maps extended fields to snake_case API output', () => {
    const record = {
      id: 1,
      branchName: 'Main Branch',
      branchCode: 'MB001',
      address: null,
      contactNo: null,
      stateId: 1,
      districtId: 2,
      cityId: 3,
      parentId: null,
      pin: '411001',
      lat: { toString: () => '18.5204000' } as never,
      long: { toString: () => '73.8567000' } as never,
      roTypeId: 4,
      roOwnershipTypeId: 5,
      menuCardId: 6,
      accountName: 'Acme',
      accountNumber: '123',
      ifsc: 'HDFC0001234',
      upiId: 'acme@hdfc',
      status: 'ACTIVE',
      recordApprovalStatus: 'APPROVED',
      pendingRequestId: null,
      createdAt: 1785153036,
      updatedAt: 1785153036,
    } as unknown as BranchMaster;

    const dto = BranchResponseDTO.fromModel(record);

    expect(dto.pin).toBe('411001');
    expect(dto.lat).toBeCloseTo(18.5204);
    expect(dto.long).toBeCloseTo(73.8567);
    expect(dto.ro_type_id).toBe(4);
    expect(dto.ro_ownership_type_id).toBe(5);
    expect(dto.menu_card_id).toBe(6);
    expect(dto.account_name).toBe('Acme');
    expect(dto.account_number).toBe('123');
    expect(dto.ifsc).toBe('HDFC0001234');
    expect(dto.upi_id).toBe('acme@hdfc');
  });

  it('maps extended fields from pending create proposedData', () => {
    const dto = BranchResponseDTO.fromPendingCreate({
      id: 99,
      entityId: null,
      changes: {
        proposedData: {
          branch_name: 'Pending',
          branch_code: 'P01',
          pin: '411001',
          ro_type_id: 1,
          ifsc: 'HDFC0001234',
        },
      },
      createdAt: 1785153036,
    } as never);

    expect(dto.pin).toBe('411001');
    expect(dto.ro_type_id).toBe(1);
    expect(dto.ifsc).toBe('HDFC0001234');
  });
});
