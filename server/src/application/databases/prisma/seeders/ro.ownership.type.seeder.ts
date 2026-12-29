import type { PrismaClient } from '@prisma/client';

const Ro_OWNERSHIP_TYPE_NAME = {
  name: 'Ro ownership type',
} as const;

export async function seedRoOwnershipType(prisma: PrismaClient) {
  console.log('🍲 Seeding ro ownership type...');

  const existing = await prisma.roOwnershipType.findFirst({
    where: { name: Ro_OWNERSHIP_TYPE_NAME.name, deletedAt: null },
  });

  if (existing) {
    console.log('✅ Ro ownership type already exists\n');
    return;
  }

  await prisma.roOwnershipType.create({
    data: {
      name: Ro_OWNERSHIP_TYPE_NAME.name,
      status: 'ACTIVE',
    },
  });

  console.log('✅ Created 1 ro ownership type\n');
}
