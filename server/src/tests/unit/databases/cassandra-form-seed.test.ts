import { parseCsvRow, parseCsvRows, stringifyCassandraValue } from '@application/databases/cassandra/scripts/cassandra-form-seed';

describe('Cassandra form seed helpers', () => {
  it('parses CSV rows with quoted values and escaped quotes', () => {
    const rows = parseCsvRows(
      'id,document\n' +
        'form-1,"{""name"":""Branch""}"\n' +
        'form-2,"{""name"":""City"",""status"":""published""}"\n'
    );

    expect(rows).toEqual([
      { id: 'form-1', document: '{"name":"Branch"}' },
      { id: 'form-2', document: '{"name":"City","status":"published"}' },
    ]);
  });

  it('stringifies Cassandra values for safe parameterized queries', () => {
    expect(stringifyCassandraValue('text')).toBe('text');
    expect(stringifyCassandraValue('123')).toBe('123');
    expect(stringifyCassandraValue('2026-10-06T00:00:00.000Z')).toBe('2026-10-06T00:00:00.000Z');
    expect(stringifyCassandraValue('1', 'version').toString()).toBe('1');
    expect(stringifyCassandraValue('')).toBe('');
  });

  it('uses conditional writes for form-version primary keys', () => {
    const versionRow = {
      form_id: 'form-1',
      version: '1',
      published_at: '2026-10-06T00:00:00.000Z',
      document: '{"name":"Branch"}',
    };

    expect(
      parseCsvRows(
        'form_id,version,published_at,document\nform-1,1,2026-10-06T00:00:00.000Z,"{""name"":""Branch""}"'
      )
    ).toEqual([versionRow]);
  });

  it('rejects CSV headers that do not include all required fields', () => {
    expect(() => parseCsvRows('id,code\nform-1,text', ['id', 'status', 'updated_at', 'document'])).toThrow(
      "CSV is missing required fields: status, updated_at, document"
    );
  });
});
