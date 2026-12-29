import fs from 'fs';
import os from 'os';
import path from 'path';
import { gunzipSync } from 'zlib';

import { gzipRotatedLogs } from '@application/utils/logArchive.util';

describe('gzipRotatedLogs', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'log-archive-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('gzips rotated log files and leaves active logs alone', async () => {
    const active = path.join(tmpDir, 'error.log');
    const rotated = path.join(tmpDir, 'error.2026-07-16.1.log');
    fs.writeFileSync(active, 'active\n');
    fs.writeFileSync(rotated, 'rotated-content\n');

    const count = await gzipRotatedLogs(tmpDir);
    expect(count).toBe(1);
    expect(fs.existsSync(active)).toBe(true);
    expect(fs.existsSync(rotated)).toBe(false);
    expect(fs.existsSync(`${rotated}.gz`)).toBe(true);
    expect(gunzipSync(fs.readFileSync(`${rotated}.gz`)).toString()).toBe('rotated-content\n');
  });

  it('returns 0 when directory is missing', async () => {
    expect(await gzipRotatedLogs(path.join(tmpDir, 'missing'))).toBe(0);
  });
});
