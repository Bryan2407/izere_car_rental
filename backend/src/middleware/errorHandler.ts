// ============================================================
// Global Error Handler
// Must be the LAST middleware registered in app.ts.
// Never exposes stack traces in production.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { AppError, badRequest } from '../utils/appError';
import { env } from '../config/env';
import logger from '../utils/logger';

interface MongoError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

/**
 * Converts Mongoose/Mongo errors into operational AppErrors.
 */
const handleMongooseError = (err: MongoError): AppError => {
  // Duplicate key
  if (err.code === 11000 && err.keyValue) {
    const field = Object.keys(err.keyValue)[0];
    return new AppError(`A record with this ${field} already exists`, 409);
  }
  return new AppError('Database error', 500);
};

const handleJWTError = (): AppError => new AppError('Invalid token. Please log in again.', 401);
const handleJWTExpiredError = (): AppError => new AppError('Your token has expired. Please log in again.', 401);

const handleValidationError = (err: Error & { errors?: Record<string, { message: string }> }): AppError => {
  if (err.errors) {
    const errors = Object.values(err.errors).map((e) => e.message);
    return new AppError('Validation failed', 400, errors);
  }
  return new AppError('Validation failed', 400);
};

const handleMulterError = (err: multer.MulterError): AppError => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return badRequest('Each image must be 5 MB or smaller');
  }
  if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    return badRequest('A vehicle can have at most 8 images');
  }
  return badRequest('The image upload could not be processed');
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction): void => {
  let error: AppError;

  // Map known error types to AppError
  if (err instanceof multer.MulterError) {
    error = handleMulterError(err);
  } else if (err.message.startsWith('Invalid file type.')) {
    error = badRequest(err.message);
  } else if (err.name === 'ValidationError') {
    error = handleValidationError(err as Error & { errors?: Record<string, { message: string }> });
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  } else if ((err as MongoError).code === 11000) {
    error = handleMongooseError(err as MongoError);
  } else if (err instanceof AppError) {
    error = err;
  } else {
    // Unknown / programming error
    logger.error('Unexpected error:', {
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
    });
    error = new AppError('An unexpected error occurred', 500);
  }

  const statusCode = error.statusCode ?? 500;

  const response: Record<string, unknown> = {
    success: false,
    message: error.message,
  };

  if (error.errors && error.errors.length > 0) {
    response.errors = error.errors;
  }

  // Expose stack trace only in development
  if (!env.isProduction && !error.isOperational) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
