/**
 * Bootstrap configuration
 * New Relic must be the first module loaded if enabled
 * Load environment variables first to check if New Relic should be enabled
 */
import path from 'path';

import dotenv from 'dotenv';

// Load environment variables from .env file
// dotenv handles missing files gracefully, no need for existence check
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

// Conditionally load New Relic APM
// Must be loaded before other imports to properly instrument the application
if (process.env.NEW_RELIC_ENABLED === 'true') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('newrelic');
  // Using console.log here is acceptable as logger is not yet initialized
  // eslint-disable-next-line no-console
  console.log('✓ New Relic APM initialized');
}

import express, { Application } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import compression from 'compression';
import { slowDown } from 'express-slow-down';
import { swaggerSpec, swaggerUiOptions } from './swagger';

import { config } from '@/config';

import routes from '@routes/index';
import {
  errorHandler,
  notFoundHandler,
  httpLoggingMiddleware,
  attachResponseHandlers,
  requestIdMiddleware,
  apiKeyAuth,
} from '@middleware/index';
import { metricsMiddleware } from '@middleware/metrics';
import { redisRateLimitMiddleware } from '@middleware/redisRateLimit.middleware';
import { connectPrisma } from '@config/database/prisma.connection';
import { connectCassandraDatabase } from '@config/database/database';
import cassandraService from '@helpers/cassandra.helper';
import redisService from '@helpers/redis.helper';

/**
 * Rate limiter configuration
 */
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: 'Too many requests from this IP, please try again later.',
});

/**
 * Speed limiter configuration
 */
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minute
  delayAfter: 50, // Allow 50 requests without delay
  delayMs: () => 500, // Add 500ms delay per request after the limit
});

/**
 * Create and configure Express application
 */
export const createApp = async (): Promise<Application> => {
  await connectPrisma();
  await connectCassandraDatabase();

  const app: Application = express();

  // Security middleware
  // Disable upgrade-insecure-requests unless explicitly enabled — it forces browsers
  // to load HTTP assets over HTTPS, which breaks Swagger UI on non-TLS servers.
  const enableUpgradeInsecureRequests = process.env.HELMET_UPGRADE_INSECURE_REQUESTS === 'true';
  app.use(
    helmet(
      enableUpgradeInsecureRequests
        ? {}
        : {
            contentSecurityPolicy: {
              directives: {
                upgradeInsecureRequests: null,
              },
            },
          }
    )
  );

  // Disable 'X-Powered-By' header for security reasons
  app.disable('x-powered-by');

  // Compress all responses
  app.use(compression());

  // CORS configuration
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: true,
    })
  );

  // Rate limiting
  // Use the Redis-backed limiter when Redis is enabled so limits are shared
  // across instances/pods (the in-memory limiter counts per-process, which
  // under-enforces behind a load balancer). Fall back to in-memory otherwise.
  app.use(
    redisService.isRedisEnabled()
      ? redisRateLimitMiddleware({
          windowMs: 60 * 1000,
          max: 100,
          message: 'Too many requests from this IP, please try again later.',
          standardHeaders: true,
          legacyHeaders: false,
        })
      : limiter
  );

  // Speed limiting
  app.use(speedLimiter);

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Serve static files from uploads directory.
  // Uploaded files are untrusted user content, so they must never be rendered
  // inline by the browser: an SVG/HTML upload served inline from this origin
  // would execute as same-origin script (stored XSS). `nosniff` stops the
  // browser from re-interpreting a file as HTML, and forcing an attachment
  // disposition makes top-level navigation download rather than render. Inline
  // <img> embedding of legitimate images still works (browsers ignore
  // Content-Disposition for image elements).
  app.use(
    '/uploads',
    express.static(path.resolve(__dirname, '../uploads'), {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Disposition', 'attachment');
        // The admin app is a different origin from this API, so same-origin CORP
        // blocks <img> previews. These bytes are still forced to download as documents.
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    })
  );

  // Request ID tracking - Must be before logger to include in logs
  app.use(requestIdMiddleware);

  // Metrics middleware - Track request metrics (conditional based on MONITORING_ENABLED)
  if (config.monitoring?.enabled) {
    app.use(metricsMiddleware);
  }

  // HTTP access logs (pino-http) + activity dual-write when LOG_HTTP_ENABLED=true
  if (config.logging.http.enabled) {
    app.use(httpLoggingMiddleware);
  }
  // app.use(errorLogger);
  app.use(attachResponseHandlers);

  // Swagger documentation
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

  // Swagger JSON endpoint
  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // Health check endpoint
  app.get('/health', async (_req, res) => {
    const { getUptimeInfo } = require('./application/utils/uptime');
    const uptimeInfo = getUptimeInfo();

    let databaseStatus: 'connected' | 'disconnected' | 'error' = 'disconnected';
    try {
      const { isPrismaReady } = await import('@config/database/prisma.connection');
      // After boot connect succeeds, do not re-run SELECT 1 on every Docker/load-balancer probe.
      databaseStatus = isPrismaReady() ? 'connected' : 'disconnected';
    } catch {
      databaseStatus = 'error';
    }

    let redisStatus = 'disconnected';

    if (!redisService.isRedisEnabled()) {
      redisStatus = 'disabled';
    } else {
      try {
        if (redisService.isReady()) {
          redisStatus = 'connected';
        }
      } catch {
        redisStatus = 'error';
      }
    }

    let sqliteStatus = 'disconnected';

    try {
      sqliteStatus = cassandraService.isReady() ? 'connected' : 'disconnected';
    } catch {
      sqliteStatus = 'error';
    }

    const isHealthy = databaseStatus === 'connected';

    res.sendCustom(
      isHealthy ? 200 : 503,
      {
        status: isHealthy ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        serverStartTime: uptimeInfo.startTime,
        uptime: {
          seconds: uptimeInfo.uptimeSeconds,
          formatted: uptimeInfo.uptimeFormatted,
        },
        environment: config.env,
        services: {
          database: databaseStatus,
          sqlite: sqliteStatus,
          redis: redisStatus,
        },
        process: {
          pid: process.pid,
          memoryUsage: process.memoryUsage(),
          cpuUsage: process.cpuUsage(),
        },
      },
      isHealthy ? 'Health check successful' : 'Health check degraded',
      isHealthy
    );
  });

  // Migration health check endpoint
  app.get('/health/migrations', async (_req, res) => {
    const {
      checkMigrationHealth,
      getMigrationStats,
    } = require('./application/utils/migrationHealth');

    try {
      const [healthResult, stats] = await Promise.all([
        checkMigrationHealth(),
        getMigrationStats(),
      ]);

      const isHealthy = healthResult.status === 'healthy' || healthResult.status === 'warning';
      const httpStatus = isHealthy ? 200 : 503;

      res.sendCustom(
        httpStatus,
        {
          ...healthResult,
          stats,
          timestamp: new Date().toISOString(),
          environment: config.env,
        },
        healthResult.message || 'Migration health check',
        isHealthy
      );
    } catch (error) {
      console.error('Migration health check failed:', error);
      res.sendServiceUnavailable('Migration health check failed');
    }
  });

  // Global API Key Authentication
  // Applied to all API routes (but not health checks or docs)
  app.use(config.apiPrefix, apiKeyAuth);

  // Routes
  app.use(config.apiPrefix, routes);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
