import type { PrismaClient } from '@prisma/client';

export async function seedPermissions(prisma: PrismaClient) {
  console.log('🔑 Seeding permissions...');

  const result = await prisma.permission.createMany({
    data: [
      { key: 'create_user', label: 'Create User' },
      { key: 'read_user', label: 'Read User' },
      { key: 'update_user', label: 'Update User' },
      { key: 'delete_user', label: 'Delete User' },
      { key: 'export_user', label: 'Export User' },
      { key: 'create_role', label: 'Create Role' },
      { key: 'read_role', label: 'Read Role' },
      { key: 'update_role', label: 'Update Role' },
      { key: 'delete_role', label: 'Delete Role' },
    ],
    skipDuplicates: true,
  });

  console.log(`✅ Created ${result.count} permissions\n`);
}
