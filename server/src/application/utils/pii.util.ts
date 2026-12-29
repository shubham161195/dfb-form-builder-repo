/**
 * PII masking helpers for logs and other low-trust sinks.
 *
 * Kept dependency-free so it can be imported from the logger configuration
 * without risking an import cycle.
 */

/**
 * Mask an email address for logging: keep the first local character and the
 * full domain, hide the rest — e.g. `john.doe@example.com` -> `j***@example.com`.
 *
 * Anything that does not look like an email is reduced to `***` rather than
 * returned verbatim, so a mislabelled value cannot leak through unmasked.
 */
export const maskEmail = (value: unknown): string => {
  if (typeof value !== 'string') {
    return '***';
  }

  const at = value.indexOf('@');
  if (at <= 0 || at === value.length - 1) {
    return '***';
  }

  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  return `${local[0]}***@${domain}`;
};
