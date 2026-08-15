// ============================================================
// Vehicle Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import vehicleService from '../services/vehicle.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  VehicleQueryInput,
} from '../validations/vehicle.validation';

export class VehicleController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateVehicleInput;
      const vehicle = await vehicleService.createVehicle(input, req.user!.userId);

      await createAuditLog({
        action: AUDIT_ACTIONS.VEHICLE_CREATED,
        req,
        targetId: vehicle._id,
        targetModel: 'Vehicle',
        details: { plateNumber: vehicle.plateNumber },
      });

      sendSuccess(res, 201, 'Vehicle created successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as VehicleQueryInput;
      const result = await vehicleService.listVehicles(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vehicle = await vehicleService.getVehicleById(param(req.params.id));
      sendSuccess(res, 200, 'Vehicle retrieved successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as UpdateVehicleInput;
      const vehicle = await vehicleService.updateVehicle(param(req.params.id), input);

      await createAuditLog({
        action: AUDIT_ACTIONS.VEHICLE_UPDATED,
        req,
        targetId: param(req.params.id),
        targetModel: 'Vehicle',
      });

      sendSuccess(res, 200, 'Vehicle updated successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await vehicleService.deleteVehicle(param(req.params.id));

      await createAuditLog({
        action: AUDIT_ACTIONS.VEHICLE_DELETED,
        req,
        targetId: param(req.params.id),
        targetModel: 'Vehicle',
      });

      sendSuccess(res, 200, 'Vehicle deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: string };
      const vehicle = await vehicleService.updateStatus(param(req.params.id), status);
      sendSuccess(res, 200, 'Vehicle status updated successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async uploadImages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        res.status(400).json({ success: false, message: 'No image files provided' });
        return;
      }
      const vehicle = await vehicleService.uploadImages(param(req.params.id), files);
      sendSuccess(res, 200, 'Images uploaded successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async removeImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const publicId = decodeURIComponent(param(req.params.publicId));
      const vehicle = await vehicleService.removeImage(param(req.params.id), publicId);
      sendSuccess(res, 200, 'Image removed successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }

  async setPrimaryImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const publicId = decodeURIComponent(param(req.params.publicId));
      const vehicle = await vehicleService.setPrimaryImage(param(req.params.id), publicId);
      sendSuccess(res, 200, 'Primary image updated successfully', { vehicle });
    } catch (err) {
      next(err);
    }
  }
}

export default new VehicleController();
