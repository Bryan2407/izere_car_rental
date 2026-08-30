// ============================================================
// Vehicle Category Routes
// ============================================================

import { Router } from 'express';
import vehicleCategoryController from '../controllers/vehicleCategory.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { USER_ROLES } from '../constants';
import { createVehicleCategorySchema } from '../validations/vehicleCategory.validation';

const router = Router();

router.get('/', vehicleCategoryController.list.bind(vehicleCategoryController));

router.post(
  '/',
  authenticate,
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(createVehicleCategorySchema),
  vehicleCategoryController.create.bind(vehicleCategoryController),
);

export default router;
