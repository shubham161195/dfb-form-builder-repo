export default {
  env: 'testing',
  port: 3001,
  apiPrefix: '/api/v1',
  encrypt_decrypt_key: '',
  app: {
    name: 'node-architecture',
    version: '1.0.0',
    env: 'testing',
  },
  database: {
    driver: 'postgres' as const,
    host: 'localhost',
    port: 5432,
    name: 'node_app_test',
    username: 'test_user',
    password: 'test_password',
  },
  cassandra: {
    enabled: false,
    contactPoints: '127.0.0.1',
    keyspace: 'node_app_test',
    localDataCenter: 'datacenter1',
    port: 9042,
    connectTimeout: 10000,
  },
  jwt: {
    secret: 'test-jwt-secret-key-at-least-32-chars!!',
    expiresIn: '15m',
    refreshSecret: 'test-jwt-refresh-secret-key-32chars!',
    refreshExpiresIn: '7d',
    issuer: 'node-architecture-app',
    audience: 'node-architecture-users',
  },
  email: {
    host: '<env:EMAIL_HOST>',
    port: '<env:EMAIL_PORT>',
    secure: '<env:EMAIL_SECURE>',
    user: '<env:EMAIL_USER>',
    password: '<env:EMAIL_PASSWORD>',
    from: '<env:EMAIL_FROM>',
    pool: '<env:EMAIL_POOL>',
    maxConnections: '<env:EMAIL_MAX_CONNECTIONS>',
    maxMessages: '<env:EMAIL_MAX_MESSAGES>',
    connectionTimeout: '<env:EMAIL_CONNECTION_TIMEOUT>',
    greetingTimeout: '<env:EMAIL_GREETING_TIMEOUT>',
    socketTimeout: '<env:EMAIL_SOCKET_TIMEOUT>',
    tls: {
      rejectUnauthorized: '<env:EMAIL_REJECT_UNAUTHORIZED>',
    },
    companyName: '<env:COMPANY_NAME>',
    supportEmail: '<env:SUPPORT_EMAIL>',
  },
  sms: {
    baseUrl: '<env:SMS_API_URL>',
    apiKey: '<env:SMS_API_KEY>',
    senderId: '<env:SMS_SENDER_ID>',
    timeout: 10000,
  },
  cors: {
    origin: 'http://localhost:3001',
  },
  logging: {
    level: 'error',
    console: {
      enabled: false,
    },
    file: {
      error: {
        enabled: false,
      },
      info: {
        enabled: false,
      },
      combined: {
        enabled: false,
      },
      access: {
        enabled: false,
      },
      fatal: {
        enabled: false,
      },
      maxSize: '20m',
      maxDays: '30d',
      datePattern: 'YYYY-MM-DD',
    },
    exception: {
      enabled: false,
    },
    rejection: {
      enabled: false,
    },
    http: {
      enabled: false,
    },
  },
  monitoring: {
    enabled: false,
  },
  newRelic: {
    enabled: false,
    licenseKey: '',
    appName: 'node-architecture-testing',
    logLevel: 'error',
    distributedTracingEnabled: false,
    loggingEnabled: false,
  },
  storage: {
    type: 'local',
    maxFileSize: 10 * 1024 * 1024,
    s3: {
      region: 'us-east-1',
      bucket: 'test-bucket',
      accessKeyId: 'test-access-key',
      secretAccessKey: 'test-secret-key',
      endpoint: '',
      forcePathStyle: true,
    },
    local: {
      basePath: './test-uploads',
      baseUrl: 'http://localhost:3001/uploads',
    },
  },
};
