import { configSchema } from '@config/env.schema';

/** Minimal well-formed resolved config used as the baseline for each case. */
const validConfig = () => ({
  env: 'testing',
  port: 3001,
  apiPrefix: '/api/v1',
  encrypt_decrypt_key: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  database: {
    driver: 'postgres',
    host: 'localhost',
    port: 5432,
    name: 'node_app',
    username: 'postgres',
    password: 'postgres123',
  },
  JWT_SECRET: 'secret',
  JWT_REFRESH_SECRET: 'refresh',
  cors: { origin: ['http://localhost:3000'] },
  monitoring: { enabled: true },
  newRelic: { enabled: false },
});

describe('configSchema', () => {
  it('accepts a well-formed configuration', () => {
    expect(configSchema.safeParse(validConfig()).success).toBe(true);
  });

  it('preserves unknown/optional blocks via passthrough (does not strip storage)', () => {
    const result = configSchema.safeParse({ ...validConfig(), storage: { type: 'local' } });
    expect(result.success).toBe(true);
    expect(result.success && (result.data as { storage?: unknown }).storage).toBeDefined();
  });

  it('rejects a non-62-character encrypt key', () => {
    const result = configSchema.safeParse({ ...validConfig(), encrypt_decrypt_key: 'too-short' });
    expect(result.success).toBe(false);
  });

  it('rejects an unresolved <env:…> placeholder for a required field', () => {
    const cfg = validConfig();
    cfg.database.host = '<env:DB_HOST>';
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
  });

  it('rejects an apiPrefix that does not start with "/"', () => {
    const result = configSchema.safeParse({ ...validConfig(), apiPrefix: 'api/v1' });
    expect(result.success).toBe(false);
  });

  it('requires JWT secrets in production', () => {
    const cfg = { ...validConfig(), env: 'prod', JWT_SECRET: undefined };
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('JWT_SECRET'))).toBe(true);
    }
  });

  it('allows missing JWT secrets outside production', () => {
    const cfg = { ...validConfig(), env: 'local', JWT_SECRET: undefined };
    expect(configSchema.safeParse(cfg).success).toBe(true);
  });

  it('rejects an unresolved <env:…> JWT secret placeholder in production', () => {
    const cfg = { ...validConfig(), env: 'prod', JWT_SECRET: '<env:JWT_SECRET>' };
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('JWT_SECRET'))).toBe(true);
    }
  });

  it('rejects a JWT secret shorter than 32 chars in production', () => {
    const cfg = {
      ...validConfig(),
      env: 'prod',
      JWT_SECRET: 'short-secret',
      JWT_REFRESH_SECRET: 'a'.repeat(40),
    };
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('JWT_SECRET'))).toBe(true);
    }
  });

  it('rejects the built-in default JWT secret in production', () => {
    const cfg = {
      ...validConfig(),
      env: 'prod',
      JWT_SECRET: 'your-super-secret-jwt-key-change-in-production',
      JWT_REFRESH_SECRET: 'a'.repeat(40),
    };
    expect(configSchema.safeParse(cfg).success).toBe(false);
  });

  it('rejects identical access and refresh secrets in production', () => {
    const shared = 'x'.repeat(40);
    const cfg = {
      ...validConfig(),
      env: 'prod',
      JWT_SECRET: shared,
      JWT_REFRESH_SECRET: shared,
    };
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('JWT_REFRESH_SECRET'))).toBe(true);
    }
  });

  it('accepts strong distinct JWT secrets in production', () => {
    const cfg = {
      ...validConfig(),
      env: 'prod',
      JWT_SECRET: 'a'.repeat(40),
      JWT_REFRESH_SECRET: 'b'.repeat(40),
    };
    expect(configSchema.safeParse(cfg).success).toBe(true);
  });

  it('aggregates multiple issues in one pass', () => {
    const cfg = validConfig();
    cfg.port = -1;
    cfg.apiPrefix = 'api';
    cfg.encrypt_decrypt_key = 'short';
    const result = configSchema.safeParse(cfg);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThanOrEqual(3);
    }
  });
});
