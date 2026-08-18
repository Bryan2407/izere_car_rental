// ============================================================
// MongoDB Atlas Connection
// ============================================================

import mongoose from 'mongoose';
import { env } from '../config/env';
import logger from '../utils/logger';

const MAX_RETRY_ATTEMPTS = 5;
const RETRY_INTERVAL_MS = 5000;

let retryCount = 0;

/**
 * Connects to MongoDB Atlas with retry logic.
 */
export const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      // These options are defaults in Mongoose 6+ but explicit for clarity
      dbName: env.MONGO_DB_NAME,
      autoIndex: !env.isProduction, // disable auto-index in production for perf
    });

    logger.info(`MongoDB connected: ${conn.connection.host}`);
    retryCount = 0;
  } catch (error) {
    retryCount++;
    logger.error(`MongoDB connection failed (attempt ${retryCount}/${MAX_RETRY_ATTEMPTS}): ${error}`);

    if (retryCount < MAX_RETRY_ATTEMPTS) {
      logger.info(`Retrying in ${RETRY_INTERVAL_MS / 1000}s...`);
      setTimeout(connectDB, RETRY_INTERVAL_MS);
    } else {
      logger.error('Max MongoDB connection attempts reached. Exiting process.');
      process.exit(1);
    }
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed due to app termination.');
  process.exit(0);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected. Attempting reconnect...');
});

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB error: ${err}`);
});
