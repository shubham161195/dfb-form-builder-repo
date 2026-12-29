export default {
  env: 'production',
  port: process.env.PORT || 3000,
  apiPrefix: '/api/v1',
  encrypt_decrypt_key: process.env.ENCRYPT_DECRYPT_KEY || '',
  app: {
    name: 'node-architecture',
    version: process.env.APP_VERSION || '1.0.0',
    env: 'production',
  },
  database: {
    driver: 'postgres' as const,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'node_app',
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  cassandra: {
    enabled: process.env.CASSANDRA_ENABLED === 'true',
    contactPoints: process.env.CASSANDRA_CONTACT_POINTS || '127.0.0.1',
    keyspace: process.env.CASSANDRA_KEYSPACE || 'node_app',
    localDataCenter: process.env.CASSANDRA_LOCAL_DC || 'datacenter1',
    port: parseInt(process.env.CASSANDRA_PORT || '9042', 10),
    connectTimeout: parseInt(process.env.CASSANDRA_CONNECT_TIMEOUT || '10000', 10),
  },
  jwt: {
    secret: '<env:JWT_SECRET>',
    expiresIn: '15m',
    refreshSecret: '<env:JWT_REFRESH_SECRET>',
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
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:4200',
      'http://10.3.33.31:3000',
      'http://localhost:5173',
      'http://10.3.33.31:4200',
    ],
  },
  logging: {
    level: 'error',
    console: {
      enabled: false,
    },
    file: {
      error: {
        enabled: true,
      },
      info: {
        enabled: true,
      },
      combined: {
        enabled: false,
      },
      access: {
        enabled: true,
      },
      fatal: {
        enabled: true,
      },
      maxSize: '50m',
      maxDays: '30d',
      datePattern: 'YYYY-MM-DD',
    },
    exception: {
      enabled: true,
    },
    rejection: {
      enabled: true,
    },
    http: {
      enabled: false,
    },
  },
  monitoring: {
    enabled: true,
  },
  newRelic: {
    enabled: false,
    licenseKey: '<env:NEW_RELIC_LICENSE_KEY>',
    appName: 'node-architecture-production',
    logLevel: 'warn',
    distributedTracingEnabled: true,
    loggingEnabled: true,
  },
  storage: {
    type: 's3',
    maxFileSize: 50 * 1024 * 1024,
    s3: {
      region: process.env.AWS_REGION || 'us-east-1',
      bucket: process.env.AWS_S3_BUCKET || '',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      endpoint: process.env.AWS_S3_ENDPOINT,
      forcePathStyle: false,
    },
    local: {
      basePath: './uploads',
      baseUrl: process.env.APP_URL || 'https://yourapp.com/uploads',
    },
  },
};
