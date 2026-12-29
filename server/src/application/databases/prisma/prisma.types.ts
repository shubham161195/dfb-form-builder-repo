/**
 * Type definitions and interfaces for Prisma ORM
 * Provides typed access to Prisma models
 */

import {
  UserMaster,
  BranchMaster,
  UserBranch,
  Role,
  Menu,
  RoleMenuPermission,
  FileMetadata,
  ShiftMaster,
} from '@prisma/client';

/**
 * Extended UserMaster type with relations
 */
export type UserMasterWithRelations = UserMaster & {
  role?: Role | null;
  primaryBranch?: BranchMaster | null;
  primaryShift?: ShiftMaster | null;
  photo?: FileMetadata | null;
  branches?: (UserBranch & {
    branch?: BranchMaster;
  })[];
};

/**
 * Extended Role type with relations
 */
export type RoleWithRelations = Role & {
  users?: UserMaster[];
  menus?: (RoleMenuPermission & {
    menu?: Menu;
  })[];
};

/**
 * Extended Menu type with relations
 */
export type MenuWithRelations = Menu & {
  parent?: Menu | null;
  children?: Menu[];
  rolePermissions?: (RoleMenuPermission & {
    role?: Role;
  })[];
};

/**
 * Extended BranchMaster type with relations
 */
export type BranchMasterWithRelations = BranchMaster & {
  users?: UserMaster[];
  userBranches?: UserBranch[];
};

/**
 * Extended FileMetadata type with relations
 */
export type FileMetadataWithRelations = FileMetadata & {
  createdByUser?: UserMaster | null;
  updatedByUser?: UserMaster | null;
};

/**
 * Pagination parameters
 */
export interface PaginationParams {
  skip?: number;
  take?: number;
  page?: number;
  limit?: number;
}

/**
 * Pagination response
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/**
 * Query options for repositories
 */
export interface QueryOptions {
  where?: Record<string, any>;
  include?: Record<string, any>;
  select?: Record<string, any>;
  orderBy?: Record<string, any>;
  skip?: number;
  take?: number;
}
