export default {
  env: 'local',
  port: 3000,
  apiPrefix: '/api/v1',
  encrypt_decrypt_key: '',
  app: {
    name: 'node-architecture',
    version: '1.0.0',
    env: 'local',
  },
  database: {
    driver: 'postgres' as const,
    host: '<env:DB_HOST>',
    port: '<env:DB_PORT>',
    name: '<env:DB_NAME>',
    username: '<env:DB_USERNAME>',
    password: '<env:DB_PASSWORD>',
  },
  cassandra: {
    enabled: false,
    contactPoints: '127.0.0.1',
    keyspace: 'node_app',
    localDataCenter: 'datacenter1',
    port: 9042,
    connectTimeout: 10000,
  },
  jwt: {
    secret: '<env:JWT_SECRET>',
    expiresIn: '1500m',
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
      'http://10.3.33.31:4153',      
    ],
  },
  logging: {
    level: 'debug',
    console: {
      enabled: true,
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
      maxSize: '20m',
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
    appName: 'node-architecture-local',
    logLevel: 'info',
    distributedTracingEnabled: true,
    loggingEnabled: true,
  },
  storage: {
    type: 'local',
    maxFileSize: 10 * 1024 * 1024,
    s3: {
      region: '<env:AWS_REGION>',
      bucket: '<env:AWS_S3_BUCKET>',
      accessKeyId: '<env:AWS_ACCESS_KEY_ID>',
      secretAccessKey: '<env:AWS_SECRET_ACCESS_KEY>',
      endpoint: '<env:AWS_S3_ENDPOINT>',
      forcePathStyle: true,
    },
    local: {
      basePath: './uploads',
      baseUrl: 'http://localhost:3000/uploads',
    },
  },
};
