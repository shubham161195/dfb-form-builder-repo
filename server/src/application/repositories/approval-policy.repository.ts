import { getNextSequence } from '../databases/cassandra/cassandra-sequence';
import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';
import { CassandraTables } from '@config/cassandra';
import { ApprovalAction, ApprovalMode, ApproverType } from '@application/constants';
import type { ApprovalPolicyRecord } from '@application/approval/approval-policy.types';

/**
 * Approval Policy Repository
 * Data access layer for approval policy configuration in Cassandra
 */
export class ApprovalPolicyRepository {
  private assertCassandraReady(): void {
    if (!cassandraService.isCassandraEnabled()) {
      throw new Error('SQLite is required for approval policies.');
    }
    if (!cassandraService.isReady()) {
      throw new Error('SQLite is not connected');
    }
  }

  private toRecord(row: Record<string, unknown>): ApprovalPolicyRecord {
    return {
      id: row.id as number,
      entityType: row.entity_type as string,
      menuRoute: row.menu_route as string,
      action: row.action as ApprovalAction,
      requiresApproval: Boolean(row.requires_approval),
      autoApproveIfMakerHasPermission: Boolean(row.auto_approve_if_maker_has_permission),
      approvalMode: row.approval_mode as ApprovalMode,
      levels: (row.levels as number | null) ?? 1,
      approverType: row.approver_type as ApproverType,
      approverRef: row.approver_ref as string,
      isActive: Boolean(row.is_active),
      createdAt: (row.created_at as Date | null) ?? new Date(),
      updatedAt: (row.updated_at as Date | null) ?? new Date(),
    };
  }

  private async findRow(
    entityType: string,
    action: ApprovalAction
  ): Promise<Record<string, unknown> | null> {
    const result = await cassandraService.execute(
      `SELECT * FROM ${CassandraTables.approvalPolicyByEntityAction} WHERE entity_type = ? AND action = ?`,
      [entityType, action]
    );
    return result.first() ?? null;
  }

  /**
   * Find an active approval policy for an entity type and action.
   *
   * @param entityType
   * @param action
   */
  async findByEntityAndAction(entityType: string, action: ApprovalAction) {
    try {
      this.assertCassandraReady();
      const row = await this.findRow(entityType, action);
      // Preserve the previous `isActive: true` filter (applied in-app; Cassandra
      // cannot add it to the primary-key lookup without a secondary index).
      if (!row || !row.is_active) {
        return null;
      }
      return this.toRecord(row);
    } catch (error) {
      logger.error({ error }, 'Error finding approval policy:');
      throw error;
    }
  }

  /**
   * Create or update an approval policy for an entity type and action.
   *
   * @param data
   */
  async upsertPolicy(data: {
    entityType: string;
    menuRoute: string;
    action: ApprovalAction;
    requiresApproval: boolean;
    autoApproveIfMakerHasPermission: boolean;
    approverType: ApproverType;
    approverRef: string;
  }) {
    this.assertCassandraReady();
    const existing = await this.findRow(data.entityType, data.action);
    const now = new Date();

    // The (entity_type, action) partition key enforces uniqueness, so an upsert
    // reuses the existing id/createdAt when a policy is already present.
    const id = existing ? (existing.id as number) : await getNextSequence('approval_policy_id');
    const createdAt = existing ? ((existing.created_at as Date | null) ?? now) : now;

    await cassandraService.execute(
      `INSERT INTO ${CassandraTables.approvalPolicyByEntityAction} (
        entity_type, action, id, menu_route, requires_approval,
        auto_approve_if_maker_has_permission, approval_mode, levels,
        approver_type, approver_ref, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.entityType,
        data.action,
        id,
        data.menuRoute,
        data.requiresApproval,
        data.autoApproveIfMakerHasPermission,
        ApprovalMode.SEQUENTIAL,
        1,
        data.approverType,
        data.approverRef,
        true,
        createdAt,
        now,
      ]
    );

    const row = await this.findRow(data.entityType, data.action);
    return this.toRecord(row as Record<string, unknown>);
  }
}

export default new ApprovalPolicyRepository();
