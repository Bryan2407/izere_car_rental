/**
 * @swagger
 * tags:
 *   name: Vehicles
 *   description: Vehicle management
 */

import { Router } from 'express';
import vehicleController from '../controllers/vehicle.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { uploadVehicleImages } from '../middleware/upload';
import { uploadLimiter } from '../middleware/rateLimiter';
import { USER_ROLES } from '../constants';
import {
  createVehicleSchema,
  updateVehicleSchema,
  updateVehicleStatusSchema,
} from '../validations/vehicle.validation';

const router = Router();

// ---- Public routes ----
router.get('/', vehicleController.list.bind(vehicleController));
router.get('/:id', vehicleController.getOne.bind(vehicleController));

// ---- Protected routes ----
router.use(authenticate);

router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(createVehicleSchema),
  vehicleController.create.bind(vehicleController),
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(updateVehicleSchema),
  vehicleController.update.bind(vehicleController),
);

router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  vehicleController.remove.bind(vehicleController),
);

router.patch(
  '/:id/status',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  validate(updateVehicleStatusSchema),
  vehicleController.updateStatus.bind(vehicleController),
);

// ---- Image routes ----
router.post(
  '/:id/images',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  uploadLimiter,
  uploadVehicleImages,
  vehicleController.uploadImages.bind(vehicleController),
);

router.delete(
  '/:id/images/:publicId',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  vehicleController.removeImage.bind(vehicleController),
);

router.patch(
  '/:id/images/:publicId/primary',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  vehicleController.setPrimaryImage.bind(vehicleController),
);

export default router;
