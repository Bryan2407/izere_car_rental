// ============================================================
// Customer Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import customerService from '../services/customer.service';
import bookingService from '../services/booking.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';
import {
  CreateCustomerInput,
  UpdateCustomerInput,
} from '../validations/customer.validation';

export class CustomerController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateCustomerInput;
      const customer = await customerService.createCustomer(input);
      sendSuccess(res, 201, 'Customer registered successfully', { customer });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as {
        page?: string;
        limit?: string;
        sort?: string;
        order?: 'asc' | 'desc';
        search?: string;
      };
      const result = await customerService.listCustomers({
        page: query.page ? parseInt(query.page) : undefined,
        limit: query.limit ? parseInt(query.limit) : undefined,
        sort: query.sort,
        order: query.order,
        search: query.search,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customer = await customerService.getCustomerById(param(req.params.id));
      sendSuccess(res, 200, 'Customer retrieved successfully', { customer });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as UpdateCustomerInput;
      const customer = await customerService.updateCustomer(param(req.params.id), input);
      sendSuccess(res, 200, 'Customer updated successfully', { customer });
    } catch (err) {
      next(err);
    }
  }

  async uploadAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ success: false, message: 'No image file provided' });
        return;
      }
      const customer = await customerService.updateAvatar(param(req.params.id), file);
      sendSuccess(res, 200, 'Avatar updated successfully', { customer });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = param(req.params.id);
      await customerService.deleteCustomer(id);

      await createAuditLog({
        action: AUDIT_ACTIONS.CUSTOMER_DELETED,
        req,
        targetId: id,
        targetModel: 'Customer',
      });

      sendSuccess(res, 200, 'Customer deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  async getBookingHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getCustomerBookingHistory(param(req.params.id));
      sendSuccess(res, 200, 'Booking history retrieved successfully', { bookings });
    } catch (err) {
      next(err);
    }
  }
}

export default new CustomerController();
