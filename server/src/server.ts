import { initializeServerStartTime, getFormattedServerUptime } from '@application/utils/uptime';
import { logger } from '@config/logger';
import { registerProcessEvents } from '@config/process';

import { createApp } from './app';

import { config } from '@/config';

/**
 * Start the Express server
 */
const startServer = async (): Promise<void> => {
  try {
    // Step 1: Initialize server start time
    initializeServerStartTime();

    // Step 2: Check database connection before starting server
    logger.info({}, '=================================');
    logger.info({}, 'Initializing application...');
    logger.info({}, '=================================');

    // Step 3: Create Express app (includes database connection)
    const app = await createApp();

    // Step 4: Start server
    const server = app.listen(config.port);
    // ***** Start Form Builder Testing *****
    server.requestTimeout = 0;
    // **** End Form Builder Testing ****

    server.once('listening', () => {
      logger.info({}, '=================================');
      logger.info({}, `✓ Server started successfully`);
      logger.info({}, `Environment: ${config.env}`);
      logger.info({}, `Port: ${config.port}`);
      logger.info({}, `Process ID: ${process.pid}`);
      logger.info({}, `API endpoint: http://localhost:${config.port}${config.apiPrefix}`);
      logger.info({}, `Health check: http://localhost:${config.port}/health`);
      logger.info({}, `Monitoring: ${config.monitoring?.enabled ? 'Enabled' : 'Disabled'}`);
      logger.info({}, `New Relic APM: ${config.newRelic?.enabled ? 'Enabled' : 'Disabled'}`);
      logger.info({}, '=================================');
    });

    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(
          {},
          `Port ${config.port} is already in use. Stop the other Node process and restart (Windows: netstat -ano | findstr :${config.port}, then taskkill /PID <pid> /F).`
        );
      } else {
        logger.error({ error }, 'Failed to start HTTP server');
      }

      process.exit(1);
    });

    // Step 5: Log uptime every hour
    setInterval(() => {
      logger.info({}, `Server uptime: ${getFormattedServerUptime()}`);
    }, 3600000); // 1 hour in milliseconds

    // Step 6: Process events (SIGINT/SIGTERM/uncaught/unhandled → gracefulShutdown)
    registerProcessEvents(server);
  } catch (error) {
    logger.error({ error: error }, '=================================');
    logger.error({ error }, '✗ Failed to start server');
    logger.error({ error: error }, '=================================');
    process.exit(1);
  }
};

// Start the server
void startServer();
