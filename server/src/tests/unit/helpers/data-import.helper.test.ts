import {
  parseImportFile,
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  IMPORT_MAX_ROWS,
} from '@application/helpers/data-import.helper';

describe('data-import.helper', () => {
  const columns = [
    { key: 'state_code', sample: 'MH' },
    { key: 'state_name', sample: 'Maharashtra' },
  ];

  it('parses CSV into row objects', async () => {
    const csv = 'state_code,state_name\nMH,Maharashtra\n';
    const rows = await parseImportFile(Buffer.from(csv), 'states.csv');
    expect(rows).toEqual([{ state_code: 'MH', state_name: 'Maharashtra' }]);
  });

  it('rejects missing headers', async () => {
    const rows = await parseImportFile(Buffer.from('state_code\nMH\n'), 'x.csv');
    expect(() => assertImportHeaders(rows, ['state_code', 'state_name'])).toThrow(/state_name/);
  });

  it('rejects over max rows', () => {
    expect(() => assertWithinImportLimits(100, IMPORT_MAX_ROWS + 1)).toThrow(/5000/);
  });

  it('builds csv template with sample row', async () => {
    const { buffer, contentType, filename } = await buildImportTemplateBuffer(
      columns,
      'csv',
      'states'
    );
    expect(contentType).toContain('csv');
    expect(filename).toMatch(/\.csv$/);
    const text = buffer.toString('utf8');
    expect(text.split('\n')[0]).toContain('state_code');
    expect(text).toContain('Maharashtra');
  });
});
