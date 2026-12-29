import { buildExcelBuffer, MENU_EXPORT_COLUMNS } from '@application/helpers/excel-export.builder';

describe('excel-export.builder', () => {
  it('should build an Excel buffer with headers and rows', async () => {
    const buffer = await buildExcelBuffer({
      sheetName: 'Menus',
      columns: MENU_EXPORT_COLUMNS,
      rows: [
        {
          id: 1,
          name: 'Dashboard',
          route: '/dashboard',
          parent_id: null,
          parent_name: '',
          icon: 'fa-dashboard',
          sort_order: 0,
          status: 'Active',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer.subarray(0, 2).toString()).toBe('PK');
  });
});
