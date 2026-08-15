// ============================================================
// Booking Code & Token Generators
// ============================================================

import crypto from 'crypto';

/**
 * Generates a unique booking code. Example: BK-20260804-A3F9
 */
export const generateBookingCode = (): string => {
  const date = new Date();
  const dateStr =
    `${date.getFullYear()}` +
    `${String(date.getMonth() + 1).padStart(2, '0')}` +
    `${String(date.getDate()).padStart(2, '0')}`;
  const random = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `BK-${dateStr}-${random}`;
};

/**
 * Generates a secure random token (for password resets, etc.).
 */
export const generateSecureToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Hashes a token for safe storage in the database.
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generates a URL-friendly slug from a string.
 */
export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};
