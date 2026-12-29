/**
 * Deploy Prisma migrations with automatic recovery for failed (P3009) migrations.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const prismaRoot = join(__dirname, '..');
const schema = join(prismaRoot, 'schema.prisma');
const migrationsDir = join(prismaRoot, 'migrations');

function quoteArg(arg: string): string {
  if (!/[\s"]/.test(arg)) {
    return arg;
  }
  return `"${arg.replace(/"/g, '\\"')}"`;
}

interface CommandResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runPrisma(args: string[], stdio: 'inherit' | 'pipe' = 'pipe'): CommandResult {
  const command = ['npx', 'prisma', ...args].map(quoteArg).join(' ');
  const result = spawnSync(command, {
    shell: true,
    encoding: 'utf8',
    stdio: stdio === 'inherit' ? 'inherit' : ['inherit', 'pipe', 'pipe'],
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }

  return {
    status: result.status ?? 1,
    stdout: (result.stdout ?? '').toString(),
    stderr: (result.stderr ?? '').toString(),
  };
}

function executeSql(sql: string): number {
  const command = ['npx', 'prisma', 'db', 'execute', '--stdin', '--schema', schema]
    .map(quoteArg)
    .join(' ');
  const result = spawnSync(command, {
    shell: true,
    encoding: 'utf8',
    input: sql,
    stdio: ['pipe', 'inherit', 'inherit'],
    env: process.env,
  });

  return result.status ?? 1;
}

function isP3009Error(output: string): boolean {
  return output.includes('P3009') || output.includes('failed migrations in the target database');
}

function getFailedMigrationNames(deployOutput: string): string[] {
  const fromOutput = [...deployOutput.matchAll(/`(\d{14}_[^`]+)` migration/g)].map(
    (match) => match[1]
  );

  // ***** Start Form Builder Testing *****
  return [...new Set(fromOutput)];
  // **** End Form Builder Testing ****
}

function recoverFailedMigration(migrationName: string): void {
  const migrationFile = join(migrationsDir, migrationName, 'migration.sql');

  // ***** Start Form Builder Testing *****
  const sqlPreview = existsSync(migrationFile) ? readFileSync(migrationFile, 'utf8') : '';
  if (!existsSync(migrationFile) || /\bDROP\s+(TABLE|TYPE)\b/i.test(sqlPreview)) {
    console.warn(`>> Rolling back failed migration without executing it: ${migrationName}`);
    const rolledBack = runPrisma(
      ['migrate', 'resolve', '--rolled-back', migrationName, '--schema', schema],
      'pipe'
    );
    if (rolledBack.status !== 0) {
      throw new Error(rolledBack.stderr || rolledBack.stdout || `Failed to roll back migration ${migrationName}`);
    }
    return;
  }
  // **** End Form Builder Testing ****

  console.log(`>> Recovering failed migration: ${migrationName}`);

  const sql = readFileSync(migrationFile, 'utf8');
  if (executeSql(sql) !== 0) {
    throw new Error(`Failed to re-apply migration SQL for ${migrationName}`);
  }

  const resolveResult = runPrisma(
    ['migrate', 'resolve', '--applied', migrationName, '--schema', schema],
    'inherit'
  );

  if (resolveResult.status !== 0) {
    throw new Error(`Failed to mark migration as applied: ${migrationName}`);
  }
}

function cleanEmptyMigrationDirs(): void {
  if (!existsSync(migrationsDir)) return;
  const entries: string[] = readdirSync(migrationsDir);
  for (const entry of entries) {
    const migrationPath = join(migrationsDir, entry);
    try {
      if (!statSync(migrationPath).isDirectory()) continue;
      const sqlFile = join(migrationPath, 'migration.sql');
      if (!existsSync(sqlFile)) {
        console.warn(`>> Removing empty/incomplete migration folder: ${entry}`);
        rmSync(migrationPath, { recursive: true, force: true });
      }
    } catch {
      // ignore individual errors
    }
  }
}

function deployMigrations(): void {
  // Remove any migration directories that have no migration.sql — these are
  // left behind when hygen creates the folder but the server restarts before
  // finishing (or when a module was discarded). Prisma migrate deploy will
  // error on such folders, crashing the container on startup.
  cleanEmptyMigrationDirs();

  const result = runPrisma(['migrate', 'deploy', '--schema', schema], 'pipe');

  const output = `${result.stdout}\n${result.stderr}`;

  if (result.status === 0) {
    if (output.trim()) {
      process.stdout.write(output);
    }
    return;
  }

  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);

  if (!isP3009Error(output)) {
    process.exit(result.status);
  }

  const failedMigrations = getFailedMigrationNames(output);

  if (failedMigrations.length === 0) {
    console.error('>> P3009 detected but no failed migrations could be identified.');
    process.exit(result.status);
  }

  console.warn(`>> Found ${failedMigrations.length} failed migration(s); attempting recovery...`);

  for (const migrationName of failedMigrations) {
    recoverFailedMigration(migrationName);
  }

  const retry = runPrisma(['migrate', 'deploy', '--schema', schema], 'inherit');
  if (retry.status !== 0) {
    process.exit(retry.status);
  }
}

deployMigrations();
