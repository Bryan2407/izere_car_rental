// ============================================================
// Rate Limiters
// Different limits for different endpoint groups.
// ============================================================

import rateLimit from 'express-rate-limit';

const createLimiter = (windowMinutes: number, max: number, message: string) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    // Skip successful requests from the count
    skipSuccessfulRequests: false,
  });

// Strict limiter for auth endpoints (login, register, forgot password)
export const authLimiter = createLimiter(
  15,
  10,
  'Too many authentication attempts. Please try again after 15 minutes.',
);

// Standard API limiter for all other routes
export const apiLimiter = createLimiter(
  15,
  200,
  'Too many requests from this IP. Please try again after 15 minutes.',
);

// Very strict limiter for password reset
export const passwordResetLimiter = createLimiter(
  60,
  5,
  'Too many password reset requests. Please try again after 1 hour.',
);

// File upload limiter
export const uploadLimiter = createLimiter(
  10,
  20,
  'Too many upload requests. Please try again after 10 minutes.',
);
