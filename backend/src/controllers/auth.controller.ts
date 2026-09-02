// ============================================================
// Auth Controller
// Thin layer: validate → call service → respond.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import authService from '../services/auth.service';
import notificationService from '../services/notification.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS, REFRESH_TOKEN_COOKIE } from '../constants';
import { env } from '../config/env';
import {
  LoginInput,
  CreateUserInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from '../validations/auth.validation';

export class AuthController {
  /**
   * POST /auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as LoginInput;
      const { user, tokens } = await authService.login(input, req.ip);

      // Set refresh token as HttpOnly cookie (production-ready)
      res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: env.isProduction ? 'strict' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      req.user = { userId: String(user._id), role: user.role };
      await createAuditLog({ action: AUDIT_ACTIONS.USER_LOGIN, req });

      sendSuccess(res, 200, 'Login successful', {
        accessToken: tokens.accessToken,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/logout
   */
  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken =
        req.cookies?.[REFRESH_TOKEN_COOKIE] ?? req.body?.refreshToken;

      await authService.logout(req.user!.userId, refreshToken);

      await createAuditLog({ action: AUDIT_ACTIONS.USER_LOGOUT, req });

      res.clearCookie(REFRESH_TOKEN_COOKIE);
      sendSuccess(res, 200, 'Logged out successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/refresh
   */
  async refreshTokens(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept token from cookie or body (for mobile clients)
      const rawToken = req.cookies?.[REFRESH_TOKEN_COOKIE] ?? req.body?.refreshToken;

      if (!rawToken) {
        res.status(401).json({ success: false, message: 'No refresh token provided' });
        return;
      }

      const tokens = await authService.refreshTokens(rawToken);

      res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: env.isProduction ? 'strict' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      sendSuccess(res, 200, 'Tokens refreshed successfully', {
        accessToken: tokens.accessToken,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/register  (admin creates staff/manager accounts)
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateUserInput;
      const user = await authService.createUser(input);

      await createAuditLog({
        action: AUDIT_ACTIONS.USER_CREATED,
        req,
        targetId: user._id,
        targetModel: 'User',
        details: { email: user.email, role: user.role },
      });

      sendSuccess(res, 201, 'User account created successfully', { user });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/forgot-password
   */
  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body as ForgotPasswordInput;
      const resetToken = await authService.forgotPassword(email);

      if (resetToken) {
        const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
        await notificationService.sendPasswordResetEmail(email, resetUrl);
      }

      // Always return success to prevent user enumeration
      sendSuccess(
        res,
        200,
        'If an account with that email exists, a password reset link has been sent.',
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/reset-password
   */
  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as ResetPasswordInput;
      await authService.resetPassword(input);
      sendSuccess(res, 200, 'Password reset successfully. Please log in with your new password.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /auth/change-password
   */
  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as ChangePasswordInput;
      await authService.changePassword(req.user!.userId, input);
      sendSuccess(res, 200, 'Password changed successfully. Please log in again.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /auth/password-change-status
   * Returns whether the current user can change their password and how many days remain.
   */
  async passwordChangeStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { default: User } = await import('../models/User.model');
      const user = await User.findById(req.user!.userId).select('+passwordLastChangedAt');
      if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }

      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
      const lastChanged = (user as typeof user & { passwordLastChangedAt?: Date }).passwordLastChangedAt
        ?? user.createdAt;
      const msSince = Date.now() - new Date(lastChanged).getTime();
      const canChange = msSince >= SEVEN_DAYS_MS;
      const daysUntilEligible = canChange
        ? 0
        : Math.ceil((SEVEN_DAYS_MS - msSince) / (1000 * 60 * 60 * 24));

      sendSuccess(res, 200, 'Password change status', { canChange, daysUntilEligible });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /auth/me
   */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getProfile(req.user!.userId);
      sendSuccess(res, 200, 'Profile retrieved successfully', { user });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /auth/me
   */
  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { firstName, lastName, phone } = req.body;
      const { default: User } = await import('../models/User.model');

      const updated = await User.findByIdAndUpdate(
        req.user!.userId,
        { $set: { firstName, lastName, phone } },
        { new: true, runValidators: true },
      );

      sendSuccess(res, 200, 'Profile updated successfully', { user: updated });
    } catch (err) {
      next(err);
    }
  }
}

export default new AuthController();
