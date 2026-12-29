import type { PrismaClient } from '@prisma/client';

const Ro_TYPE_NAME = {
  name: 'Ro type',
} as const;

export async function seedRoType(prisma: PrismaClient) {
  console.log('🍲 Seeding ro type...');

  const existing = await prisma.roTypes.findFirst({
    where: { name: Ro_TYPE_NAME.name, deletedAt: null },
  });

  if (existing) {
    console.log('✅ Ro type already exists\n');
    return;
  }

  await prisma.roTypes.create({
    data: {
      name: Ro_TYPE_NAME.name,
      status: 'ACTIVE',
    },
  });

  console.log('✅ Created 1 ro type\n');
}
