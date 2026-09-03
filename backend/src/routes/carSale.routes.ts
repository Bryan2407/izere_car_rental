/**
 * @swagger
 * tags:
 *   name: CarSales
 *   description: Vehicles listed for sale (separate from rental fleet)
 */

import { Router } from 'express';
import carSaleController from '../controllers/carSale.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { uploadVehicleImages } from '../middleware/upload';
import { uploadLimiter } from '../middleware/rateLimiter';
import { USER_ROLES } from '../constants';

const router = Router();

// ---- Public routes ----
/**
 * @swagger
 * /car-sales:
 *   get:
 *     tags: [CarSales]
 *     summary: List all active car sale listings
 *     security: []
 */
router.get('/', carSaleController.list.bind(carSaleController));

/**
 * @swagger
 * /car-sales/{id}:
 *   get:
 *     tags: [CarSales]
 *     summary: Get a single car sale listing
 *     security: []
 */
router.get('/:id', carSaleController.getOne.bind(carSaleController));

// ---- Admin routes ----
router.use(authenticate);

router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  carSaleController.create.bind(carSaleController),
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  carSaleController.update.bind(carSaleController),
);

router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  carSaleController.remove.bind(carSaleController),
);

// Image management
router.post(
  '/:id/images',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  uploadLimiter,
  uploadVehicleImages,
  carSaleController.uploadImages.bind(carSaleController),
);

router.delete(
  '/:id/images/:publicId',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  carSaleController.removeImage.bind(carSaleController),
);

router.patch(
  '/:id/images/:publicId/primary',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  carSaleController.setPrimaryImage.bind(carSaleController),
);

export default router;
