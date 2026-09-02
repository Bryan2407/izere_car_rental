/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication and user account management
 */

import { Router } from 'express';
import authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimiter';
import { USER_ROLES } from '../constants';
import {
  loginSchema,
  createUserSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateUserSchema,
} from '../validations/auth.validation';

const router = Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in with email and password
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful, returns access token
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       423:
 *         description: Account locked due to too many failed attempts
 */
router.post('/login', authLimiter, validate(loginSchema), authController.login.bind(authController));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Log out the current user
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post('/logout', authenticate, authController.logout.bind(authController));

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Obtain a new access token using a refresh token
 *     tags: [Auth]
 *     security: []
 *     responses:
 *       200:
 *         description: New access token issued
 */
router.post('/refresh', authController.refreshTokens.bind(authController));

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Create a new staff/manager account (Super Admin only)
 *     tags: [Auth]
 *     responses:
 *       201:
 *         description: User account created
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
router.post(
  '/register',
  authenticate,
  authorize(USER_ROLES.SUPER_ADMIN),
  validate(createUserSchema),
  authController.register.bind(authController),
);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request a password reset link
 *     tags: [Auth]
 *     security: []
 */
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword.bind(authController),
);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password using a token from email
 *     tags: [Auth]
 *     security: []
 */
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword.bind(authController),
);

/**
 * @swagger
 * /auth/change-password:
 *   patch:
 *     summary: Change password for the authenticated user
 *     tags: [Auth]
 */
router.patch(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword.bind(authController),
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *   patch:
 *     summary: Update current user profile
 *     tags: [Auth]
 */
router.get('/me', authenticate, authController.getProfile.bind(authController));
router.patch(
  '/me',
  authenticate,
  validate(updateUserSchema),
  authController.updateProfile.bind(authController),
);

/**
 * @swagger
 * /auth/password-change-status:
 *   get:
 *     summary: Get the current user's password change eligibility
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Returns canChange (bool) and daysUntilEligible (number)
 */
router.get(
  '/password-change-status',
  authenticate,
  authController.passwordChangeStatus.bind(authController),
);

export default router;
