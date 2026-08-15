/**
 * @swagger
 * tags:
 *   name: Payments
 *   description: Mobile money payment processing
 */

import { Router } from 'express';
import paymentController from '../controllers/payment.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { USER_ROLES } from '../constants';
import { initiatePaymentSchema, verifyPaymentSchema } from '../validations/payment.validation';

const router = Router();

// ---- Public webhook endpoints (no auth — called by MTN/Airtel servers) ----
// These are intentionally unauthenticated; security is via re-verification
router.post('/mtn/webhook', paymentController.mtnWebhook.bind(paymentController));
router.post('/airtel/webhook', paymentController.airtelWebhook.bind(paymentController));

// ---- Authenticated endpoints ----
router.use(authenticate);

router.post(
  '/initiate',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(initiatePaymentSchema),
  paymentController.initiate.bind(paymentController),
);

router.post(
  '/verify',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(verifyPaymentSchema),
  paymentController.verify.bind(paymentController),
);

router.get(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  paymentController.list.bind(paymentController),
);

router.get(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  paymentController.getOne.bind(paymentController),
);

export default router;
