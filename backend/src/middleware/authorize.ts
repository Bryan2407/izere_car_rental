// ============================================================
// Authorization Middleware - Role-Based Access Control (RBAC)
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../constants';
import { forbidden, unauthorized } from '../utils/appError';

/**
 * Restricts access to users with specific roles.
 * Usage: router.get('/admin', authenticate, authorize('super_admin', 'manager'), handler)
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(unauthorized('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden(`Role '${req.user.role}' is not allowed to access this resource`));
    }

    next();
  };
};
