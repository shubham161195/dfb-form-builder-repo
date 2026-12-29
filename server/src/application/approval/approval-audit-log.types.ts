export interface ApprovalAuditLogCreateInput {
  requestId: number;
  eventType: string;
  actorId?: number;
  fromStatus?: string;
  toStatus?: string;
  metadata?: Record<string, unknown>;
}

export interface ApprovalAuditLogRecord {
  id: string;
  requestId: number;
  eventType: string;
  actorId: number | null;
  fromStatus: string | null;
  toStatus: string | null;
  metadata: unknown;
  createdAt: Date;
  actor?: {
    id: number;
    name: string;
    email: string;
  } | null;
}
