/**
 * Prisma Database Seed
 * Seed your database with initial data
 * Run with: npx prisma db seed
 * Or: npm run prisma:seed
 */

import { prisma } from './index';
import cassandraService from '@helpers/cassandra.helper';
import {
  seedBranches,
  seedRoles,
  seedMenus,
  seedUsers,
  seedRoleMenuPermissions,
  seedPermissions,
  seedApprovalPolicies,
  seedRoType,
  seedRoOwnershipType
} from './seeders';

async function main() {
  console.log('🌱 Starting database seed...\n');

  try {
    await seedBranches(prisma);
    await seedRoles(prisma);
    await seedMenus(prisma);
    await seedUsers(prisma);
    await seedRoleMenuPermissions(prisma);
    await seedPermissions(prisma);
    await seedApprovalPolicies();
    await seedRoType(prisma);
    await seedRoOwnershipType(prisma);

    console.log('✨ Database seed completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await cassandraService.disconnect().catch(() => undefined);
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    await cassandraService.disconnect().catch(() => undefined);
    process.exit(1);
  });
