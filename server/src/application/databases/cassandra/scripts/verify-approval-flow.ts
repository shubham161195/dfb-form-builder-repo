/**
 * Smoke test for approval flow (submit -> approve -> SQLite audit history).
 * Run: npm run verify:approval-flow
 */

import {
  ApprovalAction,
  ApprovalAuditEvent,
  ApprovalEntityType,
  ApprovalRequestStatus,
  MenuRoute,
} from '@application/constants';
import cassandraService from '@helpers/cassandra.helper';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

import prisma from '../../prisma/prisma.client';
import { seedApprovalPolicies } from '../../prisma/seeders/approval-policies.seeder';

async function ensureManagerCanSubmitUsers(): Promise<void> {
  const managerRole = await prisma.role.findFirst({ where: { name: 'Manager' } });
  const usersMenu = await prisma.menu.findFirst({ where: { route: MenuRoute.USERS } });

  if (!managerRole || !usersMenu) {
    throw new Error('Manager role or users menu not found — run prisma:seed first');
  }

  await prisma.roleMenuPermission.upsert({
    where: {
      roleId_menuId: {
        roleId: managerRole.id,
        menuId: usersMenu.id,
      },
    },
    create: {
      roleId: managerRole.id,
      menuId: usersMenu.id,
      canView: true,
      canAdd: true,
      canEdit: false,
      canDelete: false,
      canExport: false,
      canStatus: false,
      canApproval: false,
    },
    update: {
      canView: true,
      canAdd: true,
      canApproval: false,
    },
  });
}

async function main(): Promise<void> {
  console.log('Verifying approval flow...\n');

  await cassandraService.connect();
  await seedApprovalPolicies();
  await ensureManagerCanSubmitUsers();

  const manager = await prisma.userMaster.findUnique({ where: { email: 'manager@example.com' } });
  const admin = await prisma.userMaster.findUnique({ where: { email: 'admin@example.com' } });
  const managerRole = await prisma.role.findFirst({ where: { name: 'Manager' } });
  const adminRole = await prisma.role.findFirst({ where: { name: 'super_admin' } });

  if (!manager || !admin || !managerRole || !adminRole) {
    throw new Error('Seed users/roles missing — run prisma:seed first');
  }

  const uniqueEmail = `approval.flow.${Date.now()}@example.com`;

  const submitResult = await approvalOrchestratorService.submit({
    entityType: ApprovalEntityType.USER,
    action: ApprovalAction.CREATE,
    menuRoute: MenuRoute.USERS,
    actor: {
      userId: manager.id,
      email: manager.email,
      role: managerRole.name,
    },
    proposedData: {
      name: 'Approval Flow Test User',
      email: uniqueEmail,
      password: 'password123',
      role_id: managerRole.id,
      branch_id: manager.branchId,
      status: 'ACTIVE',
    },
    makerComment: 'approval flow smoke test',
  });

  console.log('Submit result:', submitResult);

  if (submitResult.status !== ApprovalRequestStatus.PENDING || submitResult.autoApproved) {
    throw new Error('Expected pending non-auto-approved submission from manager');
  }

  const requestId = submitResult.approvalRequestId!;
  const historyAfterSubmit = await approvalOrchestratorService.getHistory(requestId);
  console.log('\nAudit history after submit:', historyAfterSubmit);

  if (
    historyAfterSubmit.length !== 1 ||
    historyAfterSubmit[0].eventType !== ApprovalAuditEvent.SUBMITTED
  ) {
    throw new Error('Expected one SUBMITTED audit log in Cassandra after submit');
  }

  const approved = await approvalOrchestratorService.approve(
    requestId,
    {
      userId: admin.id,
      email: admin.email,
      role: adminRole.name,
    },
    'Approved in smoke test'
  );

  console.log('\nApproved request status:', approved.status);

  if (approved.status !== ApprovalRequestStatus.APPROVED) {
    throw new Error('Expected APPROVED status after admin approval');
  }

  const createdUser = await prisma.userMaster.findUnique({ where: { email: uniqueEmail } });
  if (!createdUser) {
    throw new Error('Approved user was not created in PostgreSQL');
  }

  const historyAfterApprove = await approvalOrchestratorService.getHistory(requestId);
  console.log('\nAudit history after approve:', historyAfterApprove);

  const eventTypes = historyAfterApprove.map((log) => log.eventType);
  const expected = [
    ApprovalAuditEvent.SUBMITTED,
    ApprovalAuditEvent.STEP_APPROVED,
    ApprovalAuditEvent.APPLIED,
  ];

  for (const eventType of expected) {
    if (!eventTypes.includes(eventType)) {
      throw new Error(`Missing audit event ${eventType}. Got: ${eventTypes.join(', ')}`);
    }
  }

  console.log('\nApproval flow verification passed.');
  console.log(`  Request ID: ${requestId}`);
  console.log(`  Created user ID: ${createdUser.id}`);
  console.log(`  Cassandra audit events: ${eventTypes.join(' -> ')}`);
}

main()
  .catch((error) => {
    console.error('\nApproval flow verification failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect().catch(() => undefined);
    await cassandraService.disconnect().catch(() => undefined);
  });
