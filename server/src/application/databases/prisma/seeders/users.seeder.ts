import { PrismaClient } from '@prisma/client';
import { UserStatus } from '@application/databases/prisma/sqlite-enums';
import { hashPassword } from '@application/helpers/password.helper';

export async function seedUsers(prisma: PrismaClient) {
  console.log('👤 Seeding users...');

  const hashedPassword = await hashPassword('password123');
  const adminRole = await prisma.role.findFirst({ where: { name: 'super_admin' } });
  const managerRole = await prisma.role.findFirst({ where: { name: 'Manager' } });
  const hqBranch = await prisma.branchMaster.findFirst({ where: { branchCode: 'HQ' } });

  if (!adminRole || !managerRole) {
    throw new Error('Required roles not found for seeding users. Run role seed first.');
  }

  if (!hqBranch) {
    throw new Error('Required HQ branch not found for seeding users. Run branch seed first.');
  }

  await prisma.userMaster.createMany({
    data: [
      {
        name: 'Super User',
        email: 'admin@example.com',
        mobile: '+1234567890',
        password: hashedPassword,
        roleId: adminRole.id,
        branchId: hqBranch.id,
        status: UserStatus.ACTIVE,
      },
      {
        name: 'Manager User',
        email: 'manager@example.com',
        mobile: '+0987654321',
        password: hashedPassword,
        roleId: managerRole.id,
        branchId: hqBranch.id,
        status: UserStatus.ACTIVE,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created users\n');
}
