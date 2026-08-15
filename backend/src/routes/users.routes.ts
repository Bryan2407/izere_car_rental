/**
 * @swagger
 * tags:
 *   name: Users
 *   description: Staff user management (Super Admin only)
 */

import { Router } from 'express';
import User from '../models/User.model';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { USER_ROLES } from '../constants';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';

const router = Router();
router.use(authenticate);

// GET /users — list all staff users
router.get('/', authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER), async (req, res, next) => {
  try {
    const users = await User.find({ isActive: true }).select('-password -refreshTokens -passwordResetToken').sort({ createdAt: -1 });
    sendSuccess(res, 200, 'Users retrieved', { users });
  } catch (e) { next(e); }
});

// PATCH /users/:id — update role or activate/deactivate
router.patch('/:id', authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER), async (req, res, next) => {
  try {
    const { role, isActive, firstName, lastName, phone } = req.body as {
      role?: string; isActive?: boolean; firstName?: string; lastName?: string; phone?: string;
    };

    // Managers cannot modify super_admin accounts
    if (req.user?.role === USER_ROLES.MANAGER) {
      const target = await User.findById(req.params.id).select('role');
      if (!target) return sendError(res, 404, 'User not found');
      if (target.role === USER_ROLES.SUPER_ADMIN) {
        return sendError(res, 403, 'Managers are not allowed to modify super admin accounts');
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { ...(role && { role }), ...(typeof isActive === 'boolean' && { isActive }), ...(firstName && { firstName }), ...(lastName && { lastName }), ...(phone && { phone }) } },
      { new: true, runValidators: true },
    ).select('-password -refreshTokens');
    if (!user) return sendError(res, 404, 'User not found');
    await createAuditLog({ action: AUDIT_ACTIONS.USER_UPDATED, req, targetId: user._id, targetModel: 'User' });
    sendSuccess(res, 200, 'User updated', { user });
  } catch (e) { next(e); }
});

// DELETE /users/:id — hard delete from MongoDB
router.delete('/:id', authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER), async (req, res, next) => {
  try {
    // Managers cannot delete super_admin accounts
    if (req.user?.role === USER_ROLES.MANAGER) {
      const target = await User.findById(req.params.id).select('role');
      if (!target) return sendError(res, 404, 'User not found');
      if (target.role === USER_ROLES.SUPER_ADMIN) {
        return sendError(res, 403, 'Managers are not allowed to delete super admin accounts');
      }
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');
    await createAuditLog({ action: AUDIT_ACTIONS.USER_DELETED, req, targetId: user._id, targetModel: 'User' });
    sendSuccess(res, 200, 'User deleted permanently');
  } catch (e) { next(e); }
});

export default router;
