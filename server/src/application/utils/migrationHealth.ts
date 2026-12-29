import prisma from '../databases/prisma/prisma.client';
import { logger } from '../config/logger';

/**
 * Migration health check result interface
 */
export interface MigrationHealthResult {
  status: 'healthy' | 'warning' | 'error';
  message?: string;
  database: {
    connected: boolean;
    error?: string;
  };
  migrations: {
    executed: string[];
    count: number;
    lastMigration?: string;
    error?: string;
  };
  recommendations?: string[];
}

interface PrismaMigrationRow {
  migration_name: string;
}

const getExecutedMigrations = async (): Promise<string[]> => {
  const migrations = await prisma.$queryRaw<PrismaMigrationRow[]>`
    SELECT migration_name
    FROM _prisma_migrations
    WHERE rolled_back_at IS NULL
    ORDER BY started_at ASC
  `;

  return migrations.map((row) => row.migration_name);
};

export const checkMigrationHealth = async (): Promise<MigrationHealthResult> => {
  const result: MigrationHealthResult = {
    status: 'healthy',
    database: {
      connected: false,
    },
    migrations: {
      executed: [],
      count: 0,
    },
    recommendations: [],
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    result.database.connected = true;
  } catch (error) {
    result.status = 'error';
    result.message = 'Database connection failed';
    result.database.connected = false;
    result.database.error = error instanceof Error ? error.message : 'Unknown error';
    result.recommendations?.push('Verify DATABASE_URL and that the SQLite database file is writable');
    return result;
  }

  try {
    try {
      const executedMigrations = await getExecutedMigrations();
      result.migrations.executed = executedMigrations;
      result.migrations.count = executedMigrations.length;
      result.migrations.lastMigration = executedMigrations[executedMigrations.length - 1];
    } catch {
      result.migrations.executed = ['sqlite-db-push'];
      result.migrations.count = 1;
      result.migrations.lastMigration = 'sqlite-db-push';
    }
    result.message = 'SQLite schema is available';
  } catch (error) {
    result.status = 'error';
    result.message = 'Unable to read SQLite schema state';
    result.migrations.error = error instanceof Error ? error.message : 'Unknown error';
  }

  return result;
};

export const getMigrationStats = async (): Promise<{
  total: number;
  oldest?: string;
  newest?: string;
}> => {
  try {
    const migrations = await getExecutedMigrations();

    return {
      total: migrations.length,
      oldest: migrations[0],
      newest: migrations[migrations.length - 1],
    };
  } catch (error) {
    logger.error({ error }, 'Error getting migration stats');
    return { total: 0 };
  }
};
