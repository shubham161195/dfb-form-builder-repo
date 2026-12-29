import {
  formatDate,
  toUnixTimestamp,
  unixTimestamp,
  auditCreateTimestamps,
  auditUpdateTimestamp,
  DISPLAY_TIMEZONE,
} from '@application/helpers/date.helper';

describe('date.helper', () => {
  it('uses Asia/Kolkata for display', () => {
    expect(DISPLAY_TIMEZONE).toBe('Asia/Kolkata');
  });

  describe('unixTimestamp', () => {
    it('returns current UTC time in seconds', () => {
      const before = Math.floor(Date.now() / 1000);
      const now = unixTimestamp();
      const after = Math.floor(Date.now() / 1000);
      expect(now).toBeGreaterThanOrEqual(before);
      expect(now).toBeLessThanOrEqual(after);
    });
  });

  describe('toUnixTimestamp', () => {
    it('passes through unix seconds (UTC storage)', () => {
      expect(toUnixTimestamp(1785229987)).toBe(1785229987);
    });

    it('converts milliseconds to seconds', () => {
      expect(toUnixTimestamp(1785229987000)).toBe(1785229987);
    });

    it('converts Date and ISO string to UTC unix seconds', () => {
      expect(toUnixTimestamp(new Date('2026-07-28T12:00:00.000Z'))).toBe(1785240000);
      expect(toUnixTimestamp('2026-07-28T12:00:00.000Z')).toBe(1785240000);
    });
  });

  describe('formatDate (IST)', () => {
    it('defaults to dd-mm-yy HH:mm:ss in IST', () => {
      // 2026-07-28T09:13:07.000Z → IST 14:43:07
      expect(formatDate(1785229987)).toBe('28-07-26 14:43:07');
    });

    it('formats date-only when pattern is dd-mm-yy', () => {
      expect(formatDate(1785229987, 'dd-mm-yy')).toBe('28-07-26');
    });

    it('rolls the calendar day when UTC evening is next day in IST', () => {
      // 2026-12-31T23:59:59.000Z → IST 2027-01-01 05:29:59
      expect(formatDate('2026-12-31T23:59:59.000Z', 'dd-mm-yy')).toBe('01-01-27');
      expect(formatDate(new Date('2026-01-05T00:00:00.000Z'), 'dd-mm-yy')).toBe('05-01-26');
    });

    it('returns empty string for nullish, zero, or invalid', () => {
      expect(formatDate(null)).toBe('');
      expect(formatDate(undefined)).toBe('');
      expect(formatDate('')).toBe('');
      expect(formatDate(0)).toBe('');
      expect(formatDate('not-a-date')).toBe('');
    });
  });

  describe('audit helpers', () => {
    it('builds create and update stamp objects in unix seconds', () => {
      expect(auditCreateTimestamps(100)).toEqual({ createdAt: 100, updatedAt: 100 });
      expect(auditUpdateTimestamp(200)).toEqual({ updatedAt: 200 });
    });
  });
});
