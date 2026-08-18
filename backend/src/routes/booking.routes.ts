/**
 * @swagger
 * tags:
 *   name: Bookings
 *   description: Booking management and availability
 */

import { Router } from 'express';
import bookingController from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { USER_ROLES } from '../constants';
import {
  createBookingSchema,
  updateBookingSchema,
  cancelBookingSchema,
} from '../validations/booking.validation';

const router = Router();

// ---- Public availability ----
// Customers need to see the available fleet after selecting their rental dates.
// Keep these endpoints before the authentication middleware so the public
// catalogue can load without sending visitors to the admin login.
router.get('/availability/check', bookingController.checkAvailability.bind(bookingController));
router.get('/availability/vehicles', bookingController.availableVehicles.bind(bookingController));

// All remaining booking-management routes require authentication.
router.use(authenticate);

// ---- Booking lookup (public-facing — could be made public in production) ----
router.get('/lookup', bookingController.lookupByCode.bind(bookingController));

// ---- Blocked dates ----
router.post(
  '/blocked-dates',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  bookingController.blockDates.bind(bookingController),
);
router.delete(
  '/blocked-dates/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  bookingController.unblockDates.bind(bookingController),
);
router.get(
  '/blocked-dates/:vehicleId',
  bookingController.getBlockedDates.bind(bookingController),
);

// ---- Booking CRUD ----
router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(createBookingSchema),
  bookingController.create.bind(bookingController),
);

router.get(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  bookingController.list.bind(bookingController),
);

router.get(
  '/customer/:customerId/history',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  bookingController.customerHistory.bind(bookingController),
);

router.get(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  bookingController.getOne.bind(bookingController),
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(updateBookingSchema),
  bookingController.update.bind(bookingController),
);

// ---- Status transitions ----
router.patch(
  '/:id/confirm',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  bookingController.confirm.bind(bookingController),
);

router.patch(
  '/:id/activate',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  bookingController.activate.bind(bookingController),
);

router.patch(
  '/:id/complete',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  bookingController.complete.bind(bookingController),
);

router.patch(
  '/:id/cancel',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(cancelBookingSchema),
  bookingController.cancel.bind(bookingController),
);

export default router;
