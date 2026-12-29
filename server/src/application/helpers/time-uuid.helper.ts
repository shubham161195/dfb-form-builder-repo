import { randomBytes } from 'node:crypto';

const GREGORIAN_OFFSET = 122192928000000000n;

function toHex(value: number, width: number): string {
  return value.toString(16).padStart(width, '0');
}

/**
 * Create a time-ordered UUID string without the Cassandra driver.
 * Existing rows already store these values as text in SQLite.
 */
export function createTimeUuid(date: Date = new Date()): string {
  const timestamp = BigInt(date.getTime()) * 10000n + GREGORIAN_OFFSET;
  const timeLow = Number(timestamp & 0xffffffffn);
  const timeMid = Number((timestamp >> 32n) & 0xffffn);
  const timeHi = Number((timestamp >> 48n) & 0x0fffn) | 0x1000;
  const clockSeq = randomBytes(2);
  clockSeq[0] = (clockSeq[0] & 0x3f) | 0x80;
  const node = randomBytes(6);
  node[0] |= 0x01;

  return [
    toHex(timeLow, 8),
    toHex(timeMid, 4),
    toHex(timeHi, 4),
    clockSeq.toString('hex'),
    node.toString('hex'),
  ].join('-');
}
