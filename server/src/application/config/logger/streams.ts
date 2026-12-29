import path from 'path';

import type { Level, StreamEntry } from 'pino';
import pino from 'pino';

export interface RollOptions {
  file: string;
  frequency: 'daily';
  mkdir: true;
  limit: { count: number };
  dateFormat: string;
}

/**
 * Build pino-roll options for a flat log file under `logs/`.
 * Daily rotation, retain 30 archived files (~30 days).
 */
export const buildRollOptions = (fileName: string, retainCount = 30): RollOptions => ({
  file: path.join(process.cwd(), 'logs', fileName),
  frequency: 'daily',
  mkdir: true,
  limit: { count: retainCount },
  dateFormat: 'yyyy-MM-dd',
});

/**
 * Create a pino multistream entry backed by pino-roll.
 */
export const createRollingStream = (fileName: string, level: Level): StreamEntry => ({
  level,
  stream: pino.transport({
    target: 'pino-roll',
    options: buildRollOptions(fileName),
  }),
});
