import type { UserStatus } from '@application/databases/prisma/sqlite-enums';
import type { UserMasterWithRelations } from '@application/databases/prisma/prisma.types';
import { UserRowApprovalDTO, type PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { UserApprovalLookupMaps } from '@application/helpers/approval.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';
import { formatDate } from '@application/helpers/date.helper';

function toApiUserStatus(status: UserStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

export interface UserBranchSummary {
  id: number;
  branch_name: string;
}

export type UserDtoModel = Omit<UserMasterWithRelations, 'password'>;

function mapBranches(user: UserDtoModel): UserBranchSummary[] {
  if (!Array.isArray(user.branches)) {
    return [];
  }

  return user.branches
    .map((userBranch) => {
      const branch = userBranch.branch;
      if (!branch) {
        return null;
      }
      return {
        id: branch.id,
        branch_name: branch.branchName,
      };
    })
    .filter((branch): branch is UserBranchSummary => branch !== null);
}

/**
 * User Response DTO
 * Full user representation for detail views
 */
export class UserResponseDTO {
  id: number;
  name: string;
  email: string;
  mobile: string | null;
  mobile_no2: string | null;
  remarks: string | null;
  photo_id: number | null;
  role_id: number | null;
  role_name: string | null;
  shift_id: number | null;
  shift_name: string | null;
  branches: UserBranchSummary[];
  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;

  /**
   * Maps a user model to a full API response DTO.
   *
   * @param user
   */
  constructor(user: UserDtoModel) {
    this.id = user.id;
    this.name = user.name;
    this.email = user.email;
    this.mobile = user.mobile;
    this.mobile_no2 = user.mobileNo2 ?? null;
    this.remarks = user.remarks ?? null;
    this.photo_id = user.photoId ?? null;
    this.role_id = user.roleId ?? null;
    this.role_name = user.role?.name ?? null;
    this.shift_id = user.shiftId ?? null;
    this.shift_name = user.primaryShift?.name ?? null;
    this.branches = mapBranches(user);
    this.status = toApiUserStatus(user.status);
    this.record_approval_status = user.recordApprovalStatus;
    this.pending_request_id = user.pendingRequestId;
    this.last_login = user.lastLogin == null ? null : formatDate(user.lastLogin);
    this.created_at = formatDate(user.createdAt);
    this.updated_at = formatDate(user.updatedAt);
  }

  /**
   * Creates a response DTO from a single user model.
   *
   * @param user
   *
   * @returns UserResponseDTO instance
   */
  static fromModel(user: UserDtoModel): UserResponseDTO {
    return new UserResponseDTO(user);
  }

  /**
   * Creates response DTOs from an array of user models.
   *
   * @param users
   *
   * @returns array of UserResponseDTO instances
   */
  static fromModels(users: UserDtoModel[]): UserResponseDTO[] {
    return users.map((user) => UserResponseDTO.fromModel(user));
  }
}

/**
 * User Summary DTO
 * Lightweight user representation for list views with approval metadata
 */
export class UserSummaryDTO {
  id: number;
  name: string;
  email: string;
  mobile_no2: string | null;
  remarks: string | null;
  photo_id: number | null;
  role_id: number | null;
  role_name: string | null;
  shift_id: number | null;
  shift_name: string | null;
  branches: UserBranchSummary[];
  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Maps a user model to a summary DTO with optional approval context.
   *
   * @param user
   * @param pendingApproval
   * @param lookups
   */
  constructor(
    user: UserDtoModel,
    pendingApproval?: PendingApprovalRowSource | null,
    lookups?: UserApprovalLookupMaps
  ) {
    this.id = user.id;
    this.name = user.name;
    this.email = user.email;
    this.mobile_no2 = user.mobileNo2 ?? null;
    this.remarks = user.remarks ?? null;
    this.photo_id = user.photoId ?? null;
    this.role_id = user.roleId ?? null;
    this.role_name = user.role?.name ?? null;
    this.shift_id = user.shiftId ?? null;
    this.shift_name = user.primaryShift?.name ?? null;
    this.branches = mapBranches(user);
    this.status = toApiUserStatus(user.status);
    this.record_approval_status = resolveRecordApprovalStatus(user.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: user.status === 'ACTIVE',
    });
    this.pending_request_id = user.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval, lookups);
  }

  /**
   * Creates a summary DTO from a single user model.
   *
   * @param user
   * @param pendingApproval
   * @param lookups
   *
   * @returns UserSummaryDTO instance
   */
  static fromModel(
    user: UserDtoModel,
    pendingApproval?: PendingApprovalRowSource | null,
    lookups?: UserApprovalLookupMaps
  ): UserSummaryDTO {
    return new UserSummaryDTO(user, pendingApproval, lookups);
  }

  /**
   * Creates summary DTOs from an array of user models.
   *
   * @param users
   * @param approvalByEntityId
   * @param lookups
   *
   * @returns array of UserSummaryDTO instances
   */
  static fromModels(
    users: UserDtoModel[],
    approvalByEntityId: Map<number, PendingApprovalRowSource> = new Map(),
    lookups?: UserApprovalLookupMaps
  ): UserSummaryDTO[] {
    return users.map((user) =>
      UserSummaryDTO.fromModel(user, approvalByEntityId.get(user.id), lookups)
    );
  }
}

export interface CreateUserRequestDTO {
  name: string;
  email: string;
  password: string;
  mobile?: string;
  role_id?: number;
  shift_id?: number | null;
  branch_ids?: number[];
}

export interface UpdateUserRequestDTO {
  name?: string;
  email?: string;
  mobile?: string;
  role_id?: number;
  shift_id?: number | null;
  branch_ids?: number[];
  status?: UserStatus;
}