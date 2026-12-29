export const SENSITIVE_KEYS: readonly string[] = [
  'password',
  'confirmpassword',
  'otp',
  'pin',
  'authorization',
  'accesstoken',
  'refreshtoken',
  'secret',
  'secretkey',
  'apikey',
  'x-api-key',
  'cookie',
  'cookies',
  'creditcard',
  'cardnumber',
  'cvv',
  'ssn',
] as const;

const SENSITIVE_KEY_SET = new Set(SENSITIVE_KEYS);

const isSensitiveKey = (key: string): boolean =>
  SENSITIVE_KEY_SET.has(key.toLowerCase());

export const maskSensitiveData = (value: unknown): unknown => {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveData(item));
  }

  const result: Record<string, unknown> = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    result[key] = isSensitiveKey(key) ? '[Redacted]' : maskSensitiveData(nestedValue);
  }

  return result;
};

export const sanitizeRequestBody = (body: unknown): unknown => maskSensitiveData(body);
