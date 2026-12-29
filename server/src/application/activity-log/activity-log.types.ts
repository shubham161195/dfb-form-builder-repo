export type ActivityLogLevel = 'info' | 'warn' | 'error';

export interface ActivityLogRecord {
  eventId: string;
  dayBucket: string;
  action: string;
  module: string | null;
  entityType: string | null;
  entityId: number | null;
  actorId: number | null;
  message: string;
  /** Raw Cassandra `data` text (JSON string) or null */
  dataJson: string | null;
  level: ActivityLogLevel | string;
  createdAt: Date;
}

export interface ActivityLogListQuery {
  day: string;
  page: number;
  limit: number;
  module?: string;
  action?: string;
  level?: ActivityLogLevel;
  actorId?: number;
}

export interface ActivityLogListResult {
  data: ActivityLogRecord[];
  total: number;
  page: number;
  limit: number;
}
