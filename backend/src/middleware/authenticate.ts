// ============================================================
// Authentication Middleware
// Verifies JWT access token on every protected route.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../helpers/tokenHelper';
import { unauthorized } from '../utils/appError';

/**
 * Extracts and verifies the Bearer token from the Authorization header.
 * Attaches the decoded user payload to req.user.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(unauthorized('No token provided'));
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return next(unauthorized('No token provided'));
    }

    const decoded = verifyAccessToken(token);

    if (decoded.type !== 'access') {
      return next(unauthorized('Invalid token type'));
    }

    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch {
    next(unauthorized('Invalid or expired token'));
  }
};
