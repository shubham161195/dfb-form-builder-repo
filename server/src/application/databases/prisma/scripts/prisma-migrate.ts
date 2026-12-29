/**
 * SQLite schema sync. Prisma Migrate history from PostgreSQL is not reused;
 * `prisma db push` keeps the SQLite file aligned with the current datamodel.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const schema = join(__dirname, '..', 'schema.prisma');

function quoteArg(arg: string): string {
  if (!/[\s"]/.test(arg)) {
    return arg;
  }
  return `"${arg.replace(/"/g, '\\"')}"`;
}

const command = ['npx', 'prisma', 'db', 'push', '--schema', schema, '--skip-generate']
  .map(quoteArg)
  .join(' ');

const result = spawnSync(command, {
  shell: true,
  encoding: 'utf8',
  stdio: 'inherit',
  env: process.env,
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
