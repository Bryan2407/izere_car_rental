// ============================================================
// JWT Token Helper
// ============================================================

import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { IAuthTokens, ITokenPayload } from '../interfaces';
import { UserRole } from '../constants';

/**
 * Signs and returns both access and refresh tokens.
 */
export const signTokens = (userId: string, role: UserRole): IAuthTokens => {
  const accessPayload: ITokenPayload = { userId, role, type: 'access' };
  const refreshPayload: ITokenPayload = { userId, role, type: 'refresh' };

  const accessToken = jwt.sign(accessPayload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  const refreshToken = jwt.sign(refreshPayload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  return { accessToken, refreshToken };
};

/**
 * Verifies an access token and returns its payload.
 */
export const verifyAccessToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as ITokenPayload;
};

/**
 * Verifies a refresh token and returns its payload.
 */
export const verifyRefreshToken = (token: string): ITokenPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as ITokenPayload;
};

/**
 * Signs a short-lived password reset token (hashed externally before DB storage).
 */
export const signPasswordResetToken = (userId: string): string => {
  return jwt.sign({ userId, type: 'reset' }, env.PASSWORD_RESET_SECRET, {
    expiresIn: env.PASSWORD_RESET_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

/**
 * Verifies a password reset token.
 */
export const verifyPasswordResetToken = (token: string): { userId: string } => {
  return jwt.verify(token, env.PASSWORD_RESET_SECRET) as { userId: string };
};
