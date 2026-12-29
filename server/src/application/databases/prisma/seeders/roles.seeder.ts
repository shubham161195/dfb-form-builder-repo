import type { PrismaClient } from '@prisma/client';

export async function seedRoles(prisma: PrismaClient) {
  console.log('👨‍💼 Seeding roles...');

  const result = await prisma.role.createMany({
    data: [
      { name: 'super_admin', description: 'Administrator with full system access', status: true },
      { name: 'Manager', description: 'Manager with limited administrative access', status: true },
      { name: 'User', description: 'Regular user with basic access', status: true },
    ],
    skipDuplicates: true,
  });

  console.log(`✅ Created ${result.count} roles\n`);
}
