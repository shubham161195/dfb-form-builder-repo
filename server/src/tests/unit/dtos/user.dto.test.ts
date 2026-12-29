import { ApprovalRequestStatus, RecordApprovalStatus } from '@application/constants';
import { UserResponseDTO, UserSummaryDTO } from '@application/dtos/user.dto';

describe('UserResponseDTO', () => {
  it('maps mobile_no2, remarks, photo_id, shift_id', () => {
    const dto = UserResponseDTO.fromModel({
      id: 1,
      name: 'A',
      email: 'a@example.com',
      mobile: '1',
      mobileNo2: '2',
      remarks: 'note',
      photoId: 9,
      roleId: null,
      branchId: null,
      shiftId: 3,
      status: 'ACTIVE',
      recordApprovalStatus: 'APPROVED',
      pendingRequestId: null,
      lastLogin: null,
      createdAt: 1785153036,
      updatedAt: 1785153036,
      primaryShift: { id: 3, name: 'Morning' },
    } as any);

    expect(dto.mobile_no2).toBe('2');
    expect(dto.remarks).toBe('note');
    expect(dto.photo_id).toBe(9);
    expect(dto.shift_id).toBe(3);
    expect(dto.shift_name).toBe('Morning');
    expect(dto.last_login).toBeNull();
    expect(dto.created_at).toBe('27-07-26 17:20:36');
    expect(dto.updated_at).toBe('27-07-26 17:20:36');
  });
});

describe('UserSummaryDTO record_approval_status', () => {
  const baseUser = {
    id: 39,
    name: 'vinod dhakad 1',
    email: 'vinod-2@example.com',
    mobile: null,
    roleId: 2,
    branchId: null,
    status: 'ACTIVE',
    recordApprovalStatus: RecordApprovalStatus.REJECTED,
    pendingRequestId: null,
    createdAt: 1785153036,
    updatedAt: 1785153036,
    role: { id: 2, name: 'Manager' },
    primaryBranch: null,
    branches: [],
  } as any;

  it('shows approved when stale rejected row has no active rejection overlay', () => {
    const dto = UserSummaryDTO.fromModel(baseUser);

    expect(dto.record_approval_status).toBe(RecordApprovalStatus.APPROVED);
    expect(dto.approval.has_rejected).toBe(false);
  });

  it('keeps approved when an update rejection is shown on an approved live row', () => {
    const dto = UserSummaryDTO.fromModel(
      { ...baseUser, recordApprovalStatus: RecordApprovalStatus.APPROVED },
      {
        id: 14,
        entityId: 39,
        status: ApprovalRequestStatus.REJECTED,
        action: 'UPDATE',
        requestNo: 'APR-2026-000014',
        makerId: 2,
        createdAt: 1785153036,
        changes: {
          proposedData: { name: 'changed' },
          previousData: { name: 'vinod dhakad 1' },
        },
      } as any
    );

    expect(dto.record_approval_status).toBe(RecordApprovalStatus.APPROVED);
    expect(dto.approval.has_rejected).toBe(true);
  });

  it('keeps approved on update rejection even when db record_approval_status is stale rejected', () => {
    const dto = UserSummaryDTO.fromModel(baseUser, {
      id: 15,
      entityId: 39,
      status: ApprovalRequestStatus.REJECTED,
      action: 'UPDATE',
      requestNo: 'APR-2026-000015',
      makerId: 2,
      createdAt: 1785153036,
      changes: {
        proposedData: { name: 'vinod dhakad' },
        previousData: { name: 'vinod dhakad 1' },
      },
    } as any);

    expect(dto.record_approval_status).toBe(RecordApprovalStatus.APPROVED);
    expect(dto.approval.has_rejected).toBe(true);
  });

  it('shows rejected for records whose latest workflow is still rejected', () => {
    const dto = UserSummaryDTO.fromModel(
      { ...baseUser, status: 'INACTIVE', recordApprovalStatus: RecordApprovalStatus.REJECTED },
      {
        id: 11,
        entityId: 39,
        status: ApprovalRequestStatus.REJECTED,
        action: 'CREATE',
        requestNo: 'APR-2026-000011',
        makerId: 2,
        createdAt: 1785153036,
        changes: { proposedData: { name: 'vinod' } },
      } as any
    );

    expect(dto.record_approval_status).toBe(RecordApprovalStatus.REJECTED);
    expect(dto.approval.has_rejected).toBe(true);
  });
});
