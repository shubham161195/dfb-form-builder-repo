import type { PrismaClient } from '@prisma/client';

export async function seedMenus(prisma: PrismaClient) {
  console.log('📋 Seeding menus...');

    const items = [
       {
        name: 'Admin Panel',
        route: '/#',
        parentId: null,
        sortOrder: 1,
        isActive: true,        
      },
      {
        name: 'Menu Management',
        route: '/admin/menus',
        parentId: 1,
        sortOrder: 1,
        isActive: true
      },
      {
        name: 'Role Management',
        route: '/admin/roles',
        parentId: 1,
        sortOrder: 2,
        isActive: true,       
      },
      {
        name: 'RBAC Permission',
        route: '/admin/rbac-permissions',
        parentId: 1,
        sortOrder: 4,
        isActive: true,        
      },
      {
        name: 'Branch Management',
        route: '/admin/branches',
        parentId: 1,
        sortOrder: 3,
        isActive: true,       
      },
      {
        name: 'User Management',
        route: '/admin/users',
        parentId: 1,
        sortOrder: 5,
        isActive: true,
      },
      {
        name: 'User Management',
        route: '/admin/users',
        parentId: 1,
        sortOrder: 5,
        isActive: true,
      },
      {
        name: 'Login History',
        route: '/admin/login-history',
        parentId: 1,
        sortOrder: 5,
        isActive: true,
      },
      {
        name: 'State Management',
        route: '/admin/states',
        parentId: 1,
        sortOrder: 6,
        isActive: true,
      },
      {
        name: 'District Management',
        route: '/admin/districts',
        parentId: 1,
        sortOrder: 7,
        isActive: true,
      },
      {
        name: 'City Management',
        route: '/admin/cities',
        parentId: 1,
        sortOrder: 8,
        isActive: true,
      },
      // HYGEN_MENU_SEED_ITEMS
    ];


  for (const item of items) {
    // Routes are no longer unique, so dedupe the standard menu set by name only.
    const existing = await prisma.menu.findFirst({ where: { name: item.name } });
    if (!existing) {
      await prisma.menu.create({ data: item });
    }
  }

  console.log('✅ Created menus\n');
}
