/**
 * Prisma Database Module Exports
 * Centralized exports for database client, types, and repositories.
 */

// Client
export { default as prisma } from './prisma.client';

// Types
export type {
  UserMasterWithRelations,
  RoleWithRelations,
  MenuWithRelations,
  BranchMasterWithRelations,
  FileMetadataWithRelations,
  PaginationParams,
  PaginatedResponse,
  QueryOptions,
} from './prisma.types';

// Base repository
export { BaseRepository } from '../../repositories/base.repository';

// Entity repositories
export { UserRepository } from '../../repositories/user.repository';
export { RoleRepository } from '../../repositories/role.repository';
export { BranchRepository } from '../../repositories/branch-master.repository';
export { MenuRepository } from '../../repositories/menu.repository';
export { FileMetadataRepository } from '../../repositories/file-metadata.repository';
export { RoleMenuPermissionRepository } from '../../repositories/role-menu-permission.repository';

// Backward-compatible aliases
export { BaseRepository as BasePrismaRepository } from '../../repositories/base.repository';
export { UserRepository as UserPrismaRepository } from '../../repositories/user.repository';
export { RoleRepository as RolePrismaRepository } from '../../repositories/role.repository';
export { BranchRepository as BranchPrismaRepository } from '../../repositories/branch-master.repository';
export { MenuRepository as MenuPrismaRepository } from '../../repositories/menu.repository';
export { FileMetadataRepository as FileMetadataPrismaRepository } from '../../repositories/file-metadata.repository';
