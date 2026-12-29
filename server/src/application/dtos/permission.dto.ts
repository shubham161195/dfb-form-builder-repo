export interface PermissionFlags {
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
  import: boolean;
  status: boolean;
  approval: boolean;
}

export interface MenuPermissionDTO {
  menu_id: number;
  permissions: PermissionFlags;
}

export interface RolePermissionsResponseDTO {
  role_id: number;
  permissions: MenuPermissionDTO[];
}

export interface UpdatePermissionsRequestDTO {
  role_id: number;
  permissions: Array<{
    menu_id: number;
    view?: boolean;
    add?: boolean;
    edit?: boolean;
    delete?: boolean;
    export?: boolean;
    import?: boolean;
    status?: boolean;
    approval?: boolean;
  }>;
}

export interface MenuPermissionUpdateItem {
  menu_id: number;
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
  import: boolean;
  status: boolean;
  approval: boolean;
}