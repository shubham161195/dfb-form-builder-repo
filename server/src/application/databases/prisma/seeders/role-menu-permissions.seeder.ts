import type { PrismaClient } from '@prisma/client';

export async function seedRoleMenuPermissions(prisma: PrismaClient) {
  console.log('🔐 Seeding role menu permissions...');

  const adminRole = await prisma.role.findFirst({ where: { name: 'super_admin' } });
  if (!adminRole) {
    throw new Error(
      'Super admin role not found for role menu permissions seed. Run role seed first.'
    );
  }

  const menus = await prisma.menu.findMany({
    where: {
      isActive: true,
      route: { not: '/#' },
    },
  });

  const permissions = menus.map((menu) => ({
    roleId: adminRole.id,
    menuId: menu.id,
    canView: true,
    canAdd: true,
    canEdit: true,
    canDelete: true,
    canExport: true,
    canStatus: true,
    canApproval: true,
    canImport: true,
  }));

  if (permissions.length > 0) {
    await prisma.roleMenuPermission.createMany({
      data: permissions,
      skipDuplicates: true,
    });
  }

  await prisma.roleMenuPermission.updateMany({
    where: { roleId: adminRole.id },
    data: { canImport: true },
  });

  console.log('✅ Created role menu permissions\n');
}
