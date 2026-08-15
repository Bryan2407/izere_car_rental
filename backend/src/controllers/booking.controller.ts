// ============================================================
// Booking Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import bookingService from '../services/booking.service';
import availabilityService from '../services/availability.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';
import {
  CreateBookingInput,
  UpdateBookingInput,
  CancelBookingInput,
  BookingQueryInput,
} from '../validations/booking.validation';

export class BookingController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateBookingInput;
      const booking = await bookingService.createBooking(input);

      await createAuditLog({
        action: AUDIT_ACTIONS.BOOKING_CREATED,
        req,
        targetId: booking._id,
        targetModel: 'Booking',
        details: { bookingCode: booking.bookingCode },
      });

      sendSuccess(res, 201, 'Booking created successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as BookingQueryInput;
      const result = await bookingService.listBookings(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async lookupByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const code = req.query.code as string;
      if (!code) {
        res.status(400).json({ success: false, message: 'Booking code is required' });
        return;
      }
      const booking = await bookingService.getBookingByCode(code);
      sendSuccess(res, 200, 'Booking found', { booking });
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.getBookingById(param(req.params.id));
      sendSuccess(res, 200, 'Booking retrieved successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as UpdateBookingInput;
      const booking = await bookingService.updateBooking(param(req.params.id), input);
      sendSuccess(res, 200, 'Booking updated successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async confirm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.confirmBooking(param(req.params.id), req.user!.userId);

      await createAuditLog({
        action: AUDIT_ACTIONS.BOOKING_CONFIRMED,
        req,
        targetId: booking._id,
        targetModel: 'Booking',
        details: { bookingCode: booking.bookingCode },
      });

      sendSuccess(res, 200, 'Booking confirmed successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async activate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.activateBooking(param(req.params.id));
      sendSuccess(res, 200, 'Booking activated — vehicle is now on rental', { booking });
    } catch (err) {
      next(err);
    }
  }

  async complete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.completeBooking(param(req.params.id), req.user!.userId);

      await createAuditLog({
        action: AUDIT_ACTIONS.BOOKING_COMPLETED,
        req,
        targetId: booking._id,
        targetModel: 'Booking',
        details: { bookingCode: booking.bookingCode },
      });

      sendSuccess(res, 200, 'Booking completed successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CancelBookingInput;
      const booking = await bookingService.cancelBooking(param(req.params.id), input, req.user!.userId);

      await createAuditLog({
        action: AUDIT_ACTIONS.BOOKING_CANCELLED,
        req,
        targetId: booking._id,
        targetModel: 'Booking',
        details: { reason: input.reason },
      });

      sendSuccess(res, 200, 'Booking cancelled successfully', { booking });
    } catch (err) {
      next(err);
    }
  }

  async customerHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getCustomerBookingHistory(param(req.params.customerId));
      sendSuccess(res, 200, 'Booking history retrieved successfully', { bookings });
    } catch (err) {
      next(err);
    }
  }

  async checkAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { vehicleId, startDate, endDate } = req.query as {
        vehicleId: string;
        startDate: string;
        endDate: string;
      };
      await availabilityService.checkAvailability(vehicleId, new Date(startDate), new Date(endDate));
      sendSuccess(res, 200, 'Vehicle is available for the selected dates', { available: true });
    } catch (err) {
      next(err);
    }
  }

  async availableVehicles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, rentalType, transmission, fuelType } = req.query as Record<string, string>;
      const vehicles = await availabilityService.getAvailableVehicles(
        new Date(startDate),
        new Date(endDate),
        { rentalType, transmission, fuelType },
      );
      sendSuccess(res, 200, 'Available vehicles retrieved successfully', { vehicles });
    } catch (err) {
      next(err);
    }
  }

  async blockDates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { vehicleId, startDate, endDate, reason } = req.body as {
        vehicleId: string;
        startDate: string;
        endDate: string;
        reason: string;
      };
      const blocked = await availabilityService.blockDates(
        vehicleId,
        new Date(startDate),
        new Date(endDate),
        reason,
        req.user!.userId,
      );
      sendSuccess(res, 201, 'Dates blocked successfully', { blocked });
    } catch (err) {
      next(err);
    }
  }

  async unblockDates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await availabilityService.unblockDates(param(req.params.id));
      sendSuccess(res, 200, 'Dates unblocked successfully');
    } catch (err) {
      next(err);
    }
  }

  async getBlockedDates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const blocked = await availabilityService.getBlockedDates(param(req.params.vehicleId));
      sendSuccess(res, 200, 'Blocked dates retrieved successfully', { blocked });
    } catch (err) {
      next(err);
    }
  }
}

export default new BookingController();
