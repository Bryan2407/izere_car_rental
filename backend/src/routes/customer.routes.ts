/**
 * @swagger
 * tags:
 *   name: Customers
 *   description: Customer management
 */

import { Router } from 'express';
import customerController from '../controllers/customer.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { uploadSingle } from '../middleware/upload';
import { uploadLimiter } from '../middleware/rateLimiter';
import { USER_ROLES } from '../constants';
import { createCustomerSchema, updateCustomerSchema } from '../validations/customer.validation';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(createCustomerSchema),
  customerController.create.bind(customerController),
);

router.get(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  customerController.list.bind(customerController),
);

router.get(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  customerController.getOne.bind(customerController),
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(updateCustomerSchema),
  customerController.update.bind(customerController),
);

router.post(
  '/:id/avatar',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  uploadLimiter,
  uploadSingle,
  customerController.uploadAvatar.bind(customerController),
);

router.get(
  '/:id/bookings',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  customerController.getBookingHistory.bind(customerController),
);

router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  customerController.remove.bind(customerController),
);

export default router;
