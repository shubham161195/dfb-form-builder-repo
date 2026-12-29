import { CassandraTables } from '@config/cassandra';
import cassandraService from '@helpers/cassandra.helper';

const MAX_ATTEMPTS = 25;

const toNumber = (value: unknown): number => {
  if (value == null) {
    return 0;
  }
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  return Number(value);
};

/**
 * Atomically produce the next value of a named integer sequence.
 *
 * Cassandra has no auto-increment, and `counter` columns cannot return their
 * post-increment value atomically. We therefore use a lightweight-transaction
 * (LWT / Paxos) compare-and-set loop against a regular row, which guarantees a
 * unique, monotonically increasing value even under concurrency. This replaces
 * the MongoDB `findOneAndUpdate({$inc})` counter.
 */
export async function getNextSequence(name: string): Promise<number> {
  const table = CassandraTables.idSequences;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const result = await cassandraService.execute(
      `SELECT next_value FROM ${table} WHERE name = ?`,
      [name]
    );
    const row = result.first();

    if (!row) {
      // Sequence does not exist yet — claim the first value.
      const created = await cassandraService.execute(
        `INSERT INTO ${table} (name, next_value) VALUES (?, ?) IF NOT EXISTS`,
        [name, 1]
      );
      if (created.first()?.['[applied]']) {
        return 1;
      }
      // Lost the race; another writer created it — re-read and continue.
      continue;
    }

    const current = toNumber(row.next_value);
    const next = current + 1;

    const updated = await cassandraService.execute(
      `UPDATE ${table} SET next_value = ? WHERE name = ? IF next_value = ?`,
      [next, name, current]
    );

    if (updated.first()?.['[applied]']) {
      return next;
    }
    // CAS failed (concurrent increment) — retry.
  }

  throw new Error(`Failed to increment Cassandra sequence "${name}" after ${MAX_ATTEMPTS} attempts`);
}

/**
 * Set a sequence to at least `value` (idempotent, used by data migration/seed so
 * newly generated ids do not collide with imported ones). Never lowers a value.
 */
export async function ensureSequenceAtLeast(name: string, value: number): Promise<void> {
  const table = CassandraTables.idSequences;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const result = await cassandraService.execute(
      `SELECT next_value FROM ${table} WHERE name = ?`,
      [name]
    );
    const row = result.first();

    if (!row) {
      const created = await cassandraService.execute(
        `INSERT INTO ${table} (name, next_value) VALUES (?, ?) IF NOT EXISTS`,
        [name, value]
      );
      if (created.first()?.['[applied]']) {
        return;
      }
      continue;
    }

    const current = toNumber(row.next_value);
    if (current >= value) {
      return;
    }

    const updated = await cassandraService.execute(
      `UPDATE ${table} SET next_value = ? WHERE name = ? IF next_value = ?`,
      [value, name, current]
    );
    if (updated.first()?.['[applied]']) {
      return;
    }
  }

  throw new Error(`Failed to set Cassandra sequence "${name}" after ${MAX_ATTEMPTS} attempts`);
}
