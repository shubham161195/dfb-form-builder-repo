/**
 * Config Barrel Export
 * Centralizes all configuration exports for easy imports
 */

// Logger exports
export { logger, stream, getLoggerWithRequestId, exceptionLogger, rejectionLogger } from './logger';
export { registerProcessEvents } from './process';

// Redis configuration exports
export {
  redisConfig,
  redisClusterConfig,
  isClusterMode,
  getClusterNodes,
  RedisTTL,
  RedisKeys,
} from './redis';

// JWT configuration exports
export { jwtConfig, TokenType, validateJwtConfig } from './jwt';

// Metrics exports
export {
  register,
  httpRequestDuration,
  httpRequestCounter,
  httpRequestSize,
  httpResponseSize,
  activeRequests,
  dbQueryDuration,
  dbQueryCounter,
  dbConnectionPool,
  errorCounter,
  userOperations,
  cacheHits,
  cacheMisses,
  appInfo,
  normalizeRoutePath,
  getRequestSize,
  getResponseSize,
} from './metrics';
export { default as metricsRegistry } from './metrics';

// Cassandra configuration exports
export { CassandraTables, CassandraUdts, APPROVAL_FEED_BUCKET } from './cassandra';

// Prisma database lifecycle exports
export {
  testConnection,
  closeConnection,
  connectDatabase,
  connectCassandraDatabase,
  gracefulShutdown,
} from './database';
