// ============================================================
// CarSale Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import carSaleService, { CarSaleQueryInput, CreateCarSaleInput, UpdateCarSaleInput } from '../services/carSale.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';

export class CarSaleController {
  // ---- Public ----

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as Record<string, string>;
      const query: CarSaleQueryInput = {
        page: q.page ? parseInt(q.page, 10) : undefined,
        limit: q.limit ? parseInt(q.limit, 10) : undefined,
        sort: q.sort,
        order: q.order as 'asc' | 'desc' | undefined,
        status: q.status,
        brand: q.brand,
        fuelType: q.fuelType,
        transmission: q.transmission,
        category: q.category,
        featured: q.featured === 'true' ? true : q.featured === 'false' ? false : undefined,
        search: q.search,
        minPrice: q.minPrice ? parseFloat(q.minPrice) : undefined,
        maxPrice: q.maxPrice ? parseFloat(q.maxPrice) : undefined,
        minYear: q.minYear ? parseInt(q.minYear, 10) : undefined,
        maxYear: q.maxYear ? parseInt(q.maxYear, 10) : undefined,
        minMileage: q.minMileage ? parseInt(q.minMileage, 10) : undefined,
        maxMileage: q.maxMileage ? parseInt(q.maxMileage, 10) : undefined,
      };

      // Admin view shows all; public view shows only active listings
      const isAdmin = !!req.user;
      const result = await carSaleService.listListings(query, isAdmin);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = !!req.user;
      const listing = await carSaleService.getListingById(param(req.params.id), isAdmin);
      sendSuccess(res, 200, 'Car sale listing retrieved', { listing });
    } catch (err) {
      next(err);
    }
  }

  // ---- Admin ----

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateCarSaleInput;
      const listing = await carSaleService.createListing(input, req.user!.userId);

      await createAuditLog({
        action: AUDIT_ACTIONS.SALE_LISTING_CREATED,
        req,
        targetId: listing._id,
        targetModel: 'CarSale',
        details: { brand: listing.brand, vehicleModel: listing.vehicleModel },
      });

      sendSuccess(res, 201, 'Car sale listing created', { listing });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as UpdateCarSaleInput;
      const listing = await carSaleService.updateListing(param(req.params.id), input);

      await createAuditLog({
        action: AUDIT_ACTIONS.SALE_LISTING_UPDATED,
        req,
        targetId: listing._id,
        targetModel: 'CarSale',
      });

      sendSuccess(res, 200, 'Car sale listing updated', { listing });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await carSaleService.deleteListing(param(req.params.id));

      await createAuditLog({
        action: AUDIT_ACTIONS.SALE_LISTING_DELETED,
        req,
        targetId: param(req.params.id),
        targetModel: 'CarSale',
      });

      sendSuccess(res, 200, 'Car sale listing deleted');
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
      const listing = await carSaleService.uploadImages(param(req.params.id), files);
      sendSuccess(res, 200, 'Images uploaded successfully', { listing });
    } catch (err) {
      next(err);
    }
  }

  async removeImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const publicId = decodeURIComponent(param(req.params.publicId));
      const listing = await carSaleService.removeImage(param(req.params.id), publicId);
      sendSuccess(res, 200, 'Image removed', { listing });
    } catch (err) {
      next(err);
    }
  }

  async setPrimaryImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const publicId = decodeURIComponent(param(req.params.publicId));
      const listing = await carSaleService.setPrimaryImage(param(req.params.id), publicId);
      sendSuccess(res, 200, 'Primary image updated', { listing });
    } catch (err) {
      next(err);
    }
  }
}

export default new CarSaleController();
