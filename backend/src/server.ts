// ============================================================
// Server Entry Point
// ============================================================

import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import { connectDB } from './database/connection';
import { env } from './config/env';
import logger from './utils/logger';

const server = http.createServer(app);

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    server.listen(env.PORT, () => {
      logger.info(`
========================================
  Izere Car Rental API
  Environment : ${env.NODE_ENV}
  Port        : ${env.PORT}
  API Base    : /api/${env.API_VERSION}
  Docs        : http://localhost:${env.PORT}/api/${env.API_VERSION}/docs
========================================`);
    });

    // Handle port already in use — give a clear message instead of crashing
    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        logger.error(
          `Port ${env.PORT} is already in use. ` +
          `Kill the existing process with: npx kill-port ${env.PORT}`,
        );
        process.exit(1);
      } else {
        throw err;
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// ── Graceful Shutdown ──────────────────────────────────────────────────────────
const gracefulShutdown = (signal: string): void => {
  logger.info(`${signal} received — shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
  setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10_000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

startServer();
