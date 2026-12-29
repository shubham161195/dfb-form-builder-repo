import { z } from 'zod';

const roleIdSchema = z.coerce
  .number({
    error: 'Role ID must be a valid number',
  })
  .int('Role ID must be an integer')
  .positive('Role ID must be positive');

const menuIdSchema = z.coerce
  .number({
    error: 'Menu ID must be a valid number',
  })
  .int('Menu ID must be an integer')
  .positive('Menu ID must be positive');

/**
 * Schema for getting permissions by role ID
 */
const roleIdQuerySchema = z
  .object({
    role_id: roleIdSchema,
    search: z.string().trim().optional(),
  })
  .transform((query) => ({
    role_id: query.role_id,
    search: query.search,
  }));

export const getPermissionsSchema = z.object({
  query: roleIdQuerySchema,
});

/**
 * Schema for exporting permissions to Excel
 */
export const exportPermissionsSchema = z.object({
  query: roleIdQuerySchema,
});

const permissionFlagSchema = z
  .union([z.boolean(), z.number().int().min(0).max(1), z.string().regex(/^[01]$/)])
  .transform((val) => val === true || val === 1 || val === '1');

const flatPermissionItemSchema = z
  .object({
    menu_id: menuIdSchema,
    view: permissionFlagSchema.optional(),
    add: permissionFlagSchema.optional(),
    edit: permissionFlagSchema.optional(),
    delete: permissionFlagSchema.optional(),
    export: permissionFlagSchema.optional(),
    import: permissionFlagSchema.optional(),
    status: permissionFlagSchema.optional(),
    approval: permissionFlagSchema.optional(),
  })
  .transform((item) => ({
    menu_id: item.menu_id,
    view: item.view,
    add: item.add,
    edit: item.edit,
    delete: item.delete,
    export: item.export,
    import: item.import,
    status: item.status,
    approval: item.approval,
  }));

const nestedPermissionItemSchema = z
  .object({
    menu_id: menuIdSchema,
    permissions: z.object({
      view: permissionFlagSchema.optional(),
      add: permissionFlagSchema.optional(),
      edit: permissionFlagSchema.optional(),
      delete: permissionFlagSchema.optional(),
      export: permissionFlagSchema.optional(),
      import: permissionFlagSchema.optional(),
      status: permissionFlagSchema.optional(),
      approval: permissionFlagSchema.optional(),
    }),
  })
  .transform((item) => ({
    menu_id: item.menu_id,
    view: item.permissions.view,
    add: item.permissions.add,
    edit: item.permissions.edit,
    delete: item.permissions.delete,
    export: item.permissions.export,
    import: item.permissions.import,
    status: item.permissions.status,
    approval: item.permissions.approval,
  }));

const permissionItemSchema = z.union([flatPermissionItemSchema, nestedPermissionItemSchema]);

const permissionsBodyObjectSchema = z.object({
  role_id: roleIdSchema.optional(),
  permissions: z.array(permissionItemSchema).min(1, 'At least one menu permission is required'),
});

const permissionsBodySchema = z.preprocess((body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return body;
  }

  const record = body as Record<string, unknown>;
  if ('data' in record && record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data;
  }

  return body;
}, z.union([
  z.array(permissionItemSchema).min(1, 'At least one menu permission is required'),
  permissionsBodyObjectSchema,
]));

/**
 * Schema for updating permissions
 */
export const updatePermissionsSchema = z
  .object({
    query: z
      .object({
        role_id: z
          .string()
          .regex(/^\d+$/, 'Role ID must be a valid number')
          .transform((val) => parseInt(val, 10))
          .optional(),
      })
      .optional()
      .default({}),
    body: permissionsBodySchema,
  })
  .superRefine((data, ctx) => {
    const queryRoleId = data.query?.role_id;

    if (Array.isArray(data.body)) {
      if (!queryRoleId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Role ID is required in query params when sending permissions array directly',
          path: ['query', 'role_id'],
        });
      }
      return;
    }

    const bodyRoleId = data.body.role_id;
    if (!bodyRoleId && !queryRoleId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Role ID is required (in body or query params)',
        path: ['body', 'role_id'],
      });
    }
  })
  .transform((data) => {
    const queryRoleId = data.query?.role_id;
    const permissions = Array.isArray(data.body) ? data.body : data.body.permissions;
    const bodyRoleId = Array.isArray(data.body)
      ? queryRoleId
      : (data.body.role_id ?? queryRoleId);

    return {
      body: {
        role_id: bodyRoleId!,
        permissions,
      },
      query: data.query,
    };
  });
