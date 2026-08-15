// ============================================================
// Winston Logger - structured logging with file rotation
// ============================================================

import winston from 'winston';
import path from 'path';
import { env } from '../config/env';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

// Pretty format for development console output
const devFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack ?? message}`;
});

const transports: winston.transport[] = [
  // Error log file
  new winston.transports.File({
    filename: path.join('src', 'logs', 'error.log'),
    level: 'error',
    maxsize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
  }),
  // Combined log file
  new winston.transports.File({
    filename: path.join('src', 'logs', 'combined.log'),
    maxsize: 10 * 1024 * 1024,
    maxFiles: 10,
  }),
];

// Add colorized console output in development
if (!env.isProduction) {
  transports.push(
    new winston.transports.Console({
      format: combine(colorize(), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), errors({ stack: true }), devFormat),
    }),
  );
}

const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: combine(timestamp(), errors({ stack: true }), json()),
  defaultMeta: { service: 'izere-car-rental' },
  transports,
  // Suppress unhandled exception logging from propagating in production
  exitOnError: false,
});

export default logger;
