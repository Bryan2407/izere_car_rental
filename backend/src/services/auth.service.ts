// ============================================================
// Auth Service - all authentication business logic
// ============================================================

import crypto from 'crypto';
import User, { IUserDocument } from '../models/User.model';
import { signTokens, verifyRefreshToken, signPasswordResetToken } from '../helpers/tokenHelper';
import { IAuthTokens } from '../interfaces';
import { AppError, badRequest, conflict, notFound, unauthorized } from '../utils/appError';
import { hashToken, generateSecureToken } from '../utils/generateCode';
import { CreateUserInput, LoginInput, ChangePasswordInput, ResetPasswordInput } from '../validations/auth.validation';
import { env } from '../config/env';
import logger from '../utils/logger';
import { UserRole } from '../constants';

export class AuthService {
  /**
   * Creates a new staff/manager/super_admin user account.
   */
  async createUser(input: CreateUserInput): Promise<IUserDocument> {
    const existing = await User.findOne({ email: input.email });
    if (existing) throw conflict('A user with this email already exists');

    const user = await User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      password: input.password,
      role: input.role ?? 'staff',
      phone: input.phone,
    });

    return user;
  }

  /**
   * Authenticates a user and returns JWT access + refresh tokens.
   */
  async login(input: LoginInput, ipAddress?: string): Promise<{ user: IUserDocument; tokens: IAuthTokens }> {
    // Always fetch password field (excluded by default)
    const user = await User.findOne({ email: input.email }).select(
      '+password +loginAttempts +lockUntil +refreshTokens',
    );

    if (!user || !user.isActive) {
      throw unauthorized('Invalid email or password');
    }

    // Check if account is locked
    if (user.isLocked) {
      const minutesLeft = Math.ceil(
        ((user.lockUntil?.getTime() ?? 0) - Date.now()) / 60000,
      );
      throw new AppError(
        `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`,
        423,
      );
    }

    const isPasswordValid = await user.comparePassword(input.password);

    if (!isPasswordValid) {
      await user.incLoginAttempts();
      throw unauthorized('Invalid email or password');
    }

    // Successful login — reset lockout counters
    await User.findByIdAndUpdate(user._id, {
      $set: { loginAttempts: 0, lastLogin: new Date() },
      $unset: { lockUntil: 1 },
    });

    const tokens = signTokens(String(user._id), user.role as UserRole);

    // Store hashed refresh token (rotation)
    const hashedRefresh = hashToken(tokens.refreshToken);
    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: hashedRefresh },
    });

    logger.info(`User logged in: ${user.email} from ${ipAddress ?? 'unknown'}`);

    return { user, tokens };
  }

  /**
   * Issues new tokens using a valid refresh token (token rotation).
   */
  async refreshTokens(rawRefreshToken: string): Promise<IAuthTokens> {
    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw unauthorized('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') throw unauthorized('Invalid token type');

    const hashedToken = hashToken(rawRefreshToken);
    const user = await User.findById(payload.userId).select('+refreshTokens');

    if (!user || !user.refreshTokens.includes(hashedToken)) {
      // Possible token reuse — revoke all tokens for security
      if (user) {
        await User.findByIdAndUpdate(user._id, { $set: { refreshTokens: [] } });
        logger.warn(`Refresh token reuse detected for user: ${user.email}`);
      }
      throw unauthorized('Refresh token has been revoked');
    }

    // Rotate: remove old, issue new
    const newTokens = signTokens(String(user._id), user.role as UserRole);
    const newHashed = hashToken(newTokens.refreshToken);

    await User.findByIdAndUpdate(user._id, {
      $pull: { refreshTokens: hashedToken },
      $push: { refreshTokens: newHashed },
    });

    return newTokens;
  }

  /**
   * Logs out a user by revoking their refresh token.
   */
  async logout(userId: string, rawRefreshToken?: string): Promise<void> {
    if (rawRefreshToken) {
      const hashedToken = hashToken(rawRefreshToken);
      await User.findByIdAndUpdate(userId, {
        $pull: { refreshTokens: hashedToken },
      });
    } else {
      // Revoke all sessions
      await User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
    }
  }

  /**
   * Initiates password reset — generates a secure token stored as a hash.
   * Returns the plain token (to be sent via email in production).
   */
  async forgotPassword(email: string): Promise<string> {
    const user = await User.findOne({ email });

    // Always return success to prevent user enumeration
    if (!user) {
      logger.info(`Forgot password request for non-existent email: ${email}`);
      return '';
    }

    const resetToken = generateSecureToken();
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await User.findByIdAndUpdate(user._id, {
      passwordResetToken: hashedToken,
      passwordResetExpires: new Date(Date.now() + parseInt(env.PASSWORD_RESET_EXPIRES_IN) * 60 * 1000),
    });

    logger.info(`Password reset requested for: ${email}`);
    return resetToken;
  }

  /**
   * Resets a user's password using the plain token received via email.
   */
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const hashedToken = crypto.createHash('sha256').update(input.token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) throw badRequest('Password reset token is invalid or has expired');

    user.password = input.newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    // Invalidate all existing sessions
    (user as IUserDocument & { refreshTokens: string[] }).refreshTokens = [];
    await (user as IUserDocument).save();
  }

  /**
   * Changes the authenticated user's own password after verifying the current one.
   *
   * Rules:
   *   - Only the authenticated user can change their own password (enforced by route).
   *   - Nobody (not even super_admin) can change another user's password via this endpoint.
   *   - A password can only be changed once every 7 days.
   *     The 7-day window starts from account creation OR the last password change.
   */
  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await User.findById(userId).select('+password +refreshTokens +passwordLastChangedAt');
    if (!user) throw notFound('User');

    // ---- 7-day cooldown check ----
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const lastChanged = (user as IUserDocument & { passwordLastChangedAt?: Date }).passwordLastChangedAt
      ?? user.createdAt;  // first change window starts from account creation

    const msSinceLastChange = Date.now() - new Date(lastChanged).getTime();
    if (msSinceLastChange < SEVEN_DAYS_MS) {
      const daysLeft = Math.ceil((SEVEN_DAYS_MS - msSinceLastChange) / (1000 * 60 * 60 * 24));
      throw badRequest(
        `You can only change your password once every 7 days. Please wait ${daysLeft} more day${daysLeft === 1 ? '' : 's'}.`,
      );
    }

    // ---- Verify current password ----
    const isValid = await user.comparePassword(input.currentPassword);
    if (!isValid) throw badRequest('Current password is incorrect');

    if (input.currentPassword === input.newPassword) {
      throw badRequest('New password must be different from the current password');
    }

    // ---- Save new password + update cooldown timestamp ----
    user.password = input.newPassword;
    (user as IUserDocument & { passwordLastChangedAt: Date }).passwordLastChangedAt = new Date();
    // Revoke all other sessions for security
    (user as IUserDocument & { refreshTokens: string[] }).refreshTokens = [];
    await user.save();
  }

  /**
   * Returns the profile of the currently authenticated user.
   */
  async getProfile(userId: string): Promise<IUserDocument> {
    const user = await User.findById(userId);
    if (!user) throw notFound('User');
    return user;
  }
}

export default new AuthService();
