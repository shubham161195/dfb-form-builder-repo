import type { PrismaClient } from '@prisma/client';

const TREE_LEVELS = [
  { branchName: 'Global Headquarters', branchCode: 'HQ', address: 'Level 1 - Root headquarters' },
  { branchName: 'North America Region', branchCode: 'L02-NA', address: 'Level 2 - North America' },
  {
    branchName: 'United States Division',
    branchCode: 'L03-US',
    address: 'Level 3 - United States',
  },
  { branchName: 'East Coast Zone', branchCode: 'L04-EC', address: 'Level 4 - East Coast' },
  { branchName: 'New York State', branchCode: 'L05-NY', address: 'Level 5 - New York' },
  { branchName: 'New York City Metro', branchCode: 'L06-NYC', address: 'Level 6 - NYC Metro' },
  { branchName: 'Manhattan Borough', branchCode: 'L07-MAN', address: 'Level 7 - Manhattan' },
  { branchName: 'Midtown District', branchCode: 'L08-MID', address: 'Level 8 - Midtown' },
  { branchName: 'Times Square Area', branchCode: 'L09-TSQ', address: 'Level 9 - Times Square' },
  {
    branchName: 'Broadway Street Office',
    branchCode: 'L10-BRW',
    address: 'Level 10 - Leaf branch',
  },
] as const;

export async function seedBranches(prisma: PrismaClient) {
  console.log('🏢 Seeding branch hierarchy (10 levels)...');

  let parentId: number | null = null;
  let created = 0;

  for (const level of TREE_LEVELS) {
    const existing = await prisma.branchMaster.findFirst({
      where: { branchCode: level.branchCode, deletedAt: null },
    });

    const branch: { id: number } = existing
      ? await prisma.branchMaster.update({
          where: { id: existing.id },
          data: {
            branchName: level.branchName,
            address: level.address,
            parentId,
            status: 'ACTIVE',
          },
        })
      : await prisma.branchMaster.create({
          data: {
            branchName: level.branchName,
            branchCode: level.branchCode,
            address: level.address,
            parentId,
            status: 'ACTIVE',
          },
        });

    parentId = branch.id;
    created += 1;
  }

  console.log(`✅ Seeded ${created} branches in a ${TREE_LEVELS.length}-level tree\n`);
}
