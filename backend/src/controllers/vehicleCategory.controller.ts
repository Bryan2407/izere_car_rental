// ============================================================
// Vehicle Category Controller
// ============================================================

import { NextFunction, Request, Response } from 'express';
import vehicleCategoryService from '../services/vehicleCategory.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { CreateVehicleCategoryInput } from '../validations/vehicleCategory.validation';

export class VehicleCategoryController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await vehicleCategoryService.createCategory(req.body as CreateVehicleCategoryInput);

      await createAuditLog({
        action: AUDIT_ACTIONS.VEHICLE_CATEGORY_CREATED,
        req,
        targetId: category._id,
        targetModel: 'VehicleCategory',
        details: { name: category.name },
      });

      sendSuccess(res, 201, 'Vehicle category created successfully', { category });
    } catch (err) {
      next(err);
    }
  }

  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await vehicleCategoryService.listCategories();
      sendSuccess(res, 200, 'Vehicle categories retrieved successfully', { categories });
    } catch (err) {
      next(err);
    }
  }
}

export default new VehicleCategoryController();
