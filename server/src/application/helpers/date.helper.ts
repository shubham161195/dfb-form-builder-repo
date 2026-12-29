/**
 * Unix timestamp helpers.
 * - Storage: always UTC Unix seconds (e.g. 1785153036).
 * - Display: convert to IST (Asia/Kolkata) via {@link formatDate}.
 */

/** IANA timezone used when formatting for API / Excel display. */
export const DISPLAY_TIMEZONE = 'Asia/Kolkata';

/** Supported display patterns for {@link formatDate} (IST). */
export type DateFormatPattern = 'dd-mm-yy' | 'dd-mm-yy HH:mm:ss';

/** Current Unix time in seconds (UTC epoch). */
export function unixTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

/** Convert Date / ms / ISO string / seconds into Unix seconds (UTC). */
export function toUnixTimestamp(value: Date | number | string): number {
  if (typeof value === 'number') {
    // Values >= 1e12 are treated as milliseconds; otherwise as seconds.
    return value >= 1e12 ? Math.floor(value / 1000) : Math.floor(value);
  }
  return Math.floor(new Date(value).getTime() / 1000);
}

type IstDateParts = {
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  second: string;
};

/** Break a UTC instant into IST calendar / clock parts. */
function getIstParts(date: Date): IstDateParts {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: DISPLAY_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts: Partial<IstDateParts> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type === 'day') parts.day = part.value;
    if (part.type === 'month') parts.month = part.value;
    if (part.type === 'year') parts.year = part.value;
    if (part.type === 'hour') parts.hour = part.value === '24' ? '00' : part.value;
    if (part.type === 'minute') parts.minute = part.value;
    if (part.type === 'second') parts.second = part.value;
  }

  return {
    day: parts.day ?? '00',
    month: parts.month ?? '00',
    year: parts.year ?? '00',
    hour: parts.hour ?? '00',
    minute: parts.minute ?? '00',
    second: parts.second ?? '00',
  };
}

/**
 * Format a stored UTC Unix timestamp (seconds), Date, or parseable string
 * as IST (`Asia/Kolkata`). Default pattern includes time: `dd-mm-yy HH:mm:ss`.
 * Returns `''` for null, undefined, empty, invalid, or non-positive values.
 *
 * @example formatDate(1785229987) // "28-07-26 14:43:07"
 * @example formatDate(1785229987, 'dd-mm-yy') // "28-07-26"
 */
export function formatDate(
  value: Date | number | string | null | undefined,
  pattern: DateFormatPattern = 'dd-mm-yy HH:mm:ss'
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const seconds = toUnixTimestamp(value);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '';
  }

  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const ist = getIstParts(date);
  const datePart = `${ist.day}-${ist.month}-${ist.year}`;

  if (pattern === 'dd-mm-yy') {
    return datePart;
  }

  return `${datePart} ${ist.hour}:${ist.minute}:${ist.second}`;
}

/** Fields to set on create (UTC Unix seconds). */
export function auditCreateTimestamps(now: number = unixTimestamp()): {
  createdAt: number;
  updatedAt: number;
} {
  return { createdAt: now, updatedAt: now };
}

/** Fields to set on update (UTC Unix seconds). */
export function auditUpdateTimestamp(now: number = unixTimestamp()): {
  updatedAt: number;
} {
  return { updatedAt: now };
}
