// ============================================================
// 404 Not Found Middleware
// Catches any request that didn't match a route.
// ============================================================

import { Request, Response, NextFunction } from 'express';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  (error as Error & { statusCode: number }).statusCode = 404;
  next(error);
};
