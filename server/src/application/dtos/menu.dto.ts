import type { Menu } from '@prisma/client';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

type MenuWithRelations = Menu & {
  parent?: Menu | null;
  children?: Menu[];
};

/**
 * Menu Response DTO
 * Full menu representation with approval metadata and hierarchy
 */
export class MenuResponseDTO {
  id: number;
  name: string;
  route: string;
  parent_id: number | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  parent?: MenuSummaryDTO;
  children?: MenuResponseDTO[];

  /**
   * Maps a menu model to a response DTO with optional approval context.
   *
   * @param menu
   * @param pendingApproval
   */
  constructor(menu: MenuWithRelations, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = menu.id;
    this.name = menu.name;
    this.route = menu.route;
    this.parent_id = menu.parentId;
    this.icon = menu.icon;
    this.sort_order = menu.sortOrder;
    this.is_active = menu.isActive;
    this.record_approval_status = resolveRecordApprovalStatus(menu.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: menu.isActive,
    });
    this.pending_request_id = menu.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);

    if (menu.parent) {
      this.parent = MenuSummaryDTO.fromModel(menu.parent);
    }

    if (menu.children && menu.children.length > 0) {
      this.children = MenuResponseDTO.fromModels(menu.children);
    }
  }

  /** Creates a response DTO from a single menu model. */
  static fromModel(
    menu: MenuWithRelations,
    pendingApproval?: PendingApprovalRowSource | null
  ): MenuResponseDTO {
    return new MenuResponseDTO(menu, pendingApproval);
  }

  /** Creates response DTOs from an array of menu models. */
  static fromModels(
    menus: MenuWithRelations[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): MenuResponseDTO[] {
    return menus.map((menu) => MenuResponseDTO.fromModel(menu, pendingByEntityId.get(menu.id)));
  }

  /** Creates a response DTO from a pending create approval request. */
  static fromPendingCreate(request: PendingApprovalRowSource): MenuResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const syntheticMenu = {
      id: request.entityId ?? -request.id,
      name: String(proposed.name ?? ''),
      route: String(proposed.route ?? ''),
      parentId: (proposed.parent_id as number | null) ?? (proposed.parentId as number | null) ?? null,
      icon: (proposed.icon as string | null) ?? null,
      sortOrder: Number(proposed.sort_order ?? proposed.sortOrder ?? 0),
      isActive: (proposed.is_active as boolean | undefined) ?? proposed.isActive !== false,
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as Menu;

    return MenuResponseDTO.fromModel(syntheticMenu, request);
  }

  /** Merges approved menus with pending create requests into response DTOs. */
  static fromModelsWithPendingCreates(
    menus: MenuWithRelations[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): MenuResponseDTO[] {
    return [
      ...MenuResponseDTO.fromModels(menus, pendingByEntityId),
      ...pendingCreates.map(MenuResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * Menu Summary DTO
 * Lightweight menu representation for list and dropdown views
 */
export class MenuSummaryDTO {
  id: number;
  name: string;
  route: string;

  /** Maps a menu model to a summary DTO. */
  constructor(menu: Menu) {
    this.id = menu.id;
    this.name = menu.name;
    this.route = menu.route;
  }

  /** Creates a summary DTO from a single menu model. */
  static fromModel(menu: Menu): MenuSummaryDTO {
    return new MenuSummaryDTO(menu);
  }

  /** Creates summary DTOs from an array of menu models. */
  static fromModels(menus: Menu[]): MenuSummaryDTO[] {
    return menus.map((menu) => MenuSummaryDTO.fromModel(menu));
  }
}

/**
 * Menu Tree DTO
 * Hierarchical menu node for internal tree building
 */
export class MenuTreeDTO {
  id: number;
  name: string;
  route: string;
  icon: string | null;
  sort_order: number;
  children: MenuTreeDTO[];

  /** Maps a menu model to a tree node DTO. */
  constructor(menu: MenuWithRelations) {
    this.id = menu.id;
    this.name = menu.name;
    this.route = menu.route;
    this.icon = menu.icon;
    this.sort_order = menu.sortOrder;
    this.children = menu.children ? MenuTreeDTO.fromModels(menu.children) : [];
  }

  /** Creates a tree DTO from a single menu model. */
  static fromModel(menu: MenuWithRelations): MenuTreeDTO {
    return new MenuTreeDTO(menu);
  }

  /** Creates tree DTOs from an array of menu models. */
  static fromModels(menus: MenuWithRelations[]): MenuTreeDTO[] {
    return menus.map((menu) => MenuTreeDTO.fromModel(menu));
  }
}

export type MenuTreeInput = {
  id: number;
  name: string;
  route: string;
  parent_id: number | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  children?: MenuTreeInput[];
};

/**
 * Menu Tree Response DTO
 * API-facing hierarchical menu tree node
 */
export class MenuTreeResponseDTO {
  id: number;
  name: string;
  route: string;
  icon: string | null;
  sort_order: number;
  children: MenuTreeResponseDTO[];

  /** Maps a tree input node to a response DTO. */
  constructor(node: MenuTreeInput) {
    this.id = node.id;
    this.name = node.name;
    this.route = node.route;
    this.icon = node.icon;
    this.sort_order = node.sort_order;
    this.children = (node.children ?? []).map((child) => MenuTreeResponseDTO.fromTreeNode(child));
  }

  /** Creates a tree response DTO from a single tree node. */
  static fromTreeNode(node: MenuTreeInput): MenuTreeResponseDTO {
    return new MenuTreeResponseDTO(node);
  }

  /** Creates tree response DTOs from an array of tree nodes. */
  static fromTreeNodes(nodes: MenuTreeInput[]): MenuTreeResponseDTO[] {
    return nodes.map((node) => MenuTreeResponseDTO.fromTreeNode(node));
  }
}

export interface CreateMenuRequestDTO {
  name: string;
  route: string;
  parent_id?: number | null;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateMenuRequestDTO {
  name?: string;
  route?: string;
  parent_id?: number | null;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface ReorderMenuRequestDTO {
  menu_orders: { id: number; sort_order: number }[];
}