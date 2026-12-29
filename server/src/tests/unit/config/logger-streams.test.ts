import { buildRollOptions } from '@config/logger/streams';

describe('buildRollOptions', () => {
  it('uses daily frequency and 30-file limit under logs/', () => {
    const opts = buildRollOptions('error.log');
    expect(opts.frequency).toBe('daily');
    expect(opts.limit).toEqual({ count: 30 });
    expect(opts.mkdir).toBe(true);
    expect(String(opts.file).replace(/\\/g, '/')).toMatch(/logs\/error\.log$/);
  });
});
