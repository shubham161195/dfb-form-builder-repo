import fs from 'fs';
import path from 'path';
import { createGzip } from 'zlib';
import { pipeline } from 'stream/promises';
import { createReadStream, createWriteStream } from 'fs';

/**
 * Gzip rotated (non-active) `.log` files under `logsDir`.
 * Active files named exactly `access.log`, `app.log`, etc. are left alone.
 * Dated/numbered roll files (e.g. `error.2026-07-16.1.log`) are compressed
 * and the original is removed.
 *
 * @returns number of files compressed
 */
export const gzipRotatedLogs = async (logsDir: string): Promise<number> => {
  if (!fs.existsSync(logsDir)) {
    return 0;
  }

  const activeNames = new Set([
    'access.log',
    'app.log',
    'error.log',
    'fatal.log',
    'exception.log',
    'rejection.log',
    'combined.log',
    'info.log',
  ]);

  const entries = await fs.promises.readdir(logsDir);
  let compressed = 0;

  for (const name of entries) {
    if (!name.endsWith('.log') || name.endsWith('.gz')) {
      continue;
    }
    if (activeNames.has(name)) {
      continue;
    }

    const src = path.join(logsDir, name);
    const dest = `${src}.gz`;

    try {
      const stat = await fs.promises.stat(src);
      if (!stat.isFile()) {
        continue;
      }
      if (fs.existsSync(dest)) {
        continue;
      }

      await pipeline(createReadStream(src), createGzip(), createWriteStream(dest));
      await fs.promises.unlink(src);
      compressed += 1;
    } catch {
      // best-effort archival — skip failures
    }
  }

  return compressed;
};
