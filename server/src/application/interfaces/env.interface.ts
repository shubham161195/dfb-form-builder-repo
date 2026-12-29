export type DatabaseDialect = 'postgres' | 'mysql' | 'sqlite' | 'mssql';

// Email Configuration
export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  pool: boolean;
  maxConnections: number;
  maxMessages: number;
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
  tls: {
    rejectUnauthorized: boolean;
  };
  companyName: string;
  supportEmail: string;
}

// SMS Configuration
export interface SmsConfig {
  baseUrl: string;
  apiKey: string;
  senderId: string;
  timeout: number;
}

export interface envInterface {
  env: string;
  port: number;
  apiPrefix: string;
  encrypt_decrypt_key: string;
  app: {
    name: string;
    version: string;
    env: string;
  };
  database: {
    driver: DatabaseDialect;
    host: string;
    port: number;
    name: string;
    username: string;
    password: string;
  };
  email: EmailConfig;
  sms: SmsConfig;
  cassandra?: {
    enabled: boolean;
    contactPoints: string;
    keyspace: string;
    localDataCenter: string;
    port: number;
    connectTimeout: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret?: string;
    refreshExpiresIn?: string;
    issuer?: string;
    audience?: string;
  };
  JWT_SECRET?: string;
  JWT_REFRESH_SECRET?: string;
  JWT_ACCESS_TOKEN_EXPIRY?: string;
  JWT_REFRESH_TOKEN_EXPIRY?: string;
  JWT_ISSUER?: string;
  JWT_AUDIENCE?: string;
  cors: {
    origin: string;
  };
  logging: {
    level: string;
    console: {
      enabled: boolean;
    };
    file: {
      error: {
        enabled: boolean;
      };
      info: {
        enabled: boolean;
      };
      combined: {
        enabled: boolean;
      };
      access: {
        enabled: boolean;
      };
      fatal: {
        enabled: boolean;
      };
      maxSize: string;
      maxDays: string;
      datePattern: string;
    };
    exception: {
      enabled: boolean;
    };
    rejection: {
      enabled: boolean;
    };
    http: {
      enabled: boolean;
    };
  };
  approval?: {
    /**
     * Explicit maker-checker toggle (env `APPROVAL_ENABLED`). When set, it
     * overrides the fallback of inferring activity from Cassandra availability.
     */
    enabled?: boolean;
  };
  monitoring: {
    enabled: boolean;
  };
  newRelic: {
    enabled: boolean;
    licenseKey: string;
    appName: string;
    logLevel: string;
    distributedTracingEnabled: boolean;
    loggingEnabled: boolean;
  };
  storage?: {
    type: 's3' | 'local';
    maxFileSize?: number;
    s3?: {
      region: string;
      bucket: string;
      accessKeyId: string;
      secretAccessKey: string;
      endpoint?: string;
      forcePathStyle?: boolean;
    };
    local?: {
      basePath: string;
      baseUrl: string;
    };
  };
}
