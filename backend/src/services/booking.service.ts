// ============================================================
// Booking Service
// ============================================================

import mongoose, { SortOrder, Types } from 'mongoose';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;
import Booking, { IBookingDocument } from '../models/Booking.model';
import Vehicle from '../models/Vehicle.model';
import Customer from '../models/Customer.model';
import availabilityService from './availability.service';
import { calculateBookingCost } from '../helpers/bookingCost';
import { generateBookingCode } from '../utils/generateCode';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import { notFound, badRequest } from '../utils/appError';
import { BOOKING_STATUS, VEHICLE_STATUS } from '../constants';
import {
  CreateBookingInput,
  UpdateBookingInput,
  CancelBookingInput,
  BookingQueryInput,
} from '../validations/booking.validation';

export class BookingService {
  /**
   * Creates a new booking after availability and data validation.
   * Automatically calculates the full cost breakdown.
   */
  async createBooking(input: CreateBookingInput): Promise<IBookingDocument> {
    const [customer, vehicle] = await Promise.all([
      Customer.findById(input.customerId),
      Vehicle.findById(input.vehicleId),
    ]);

    if (!customer || !customer.isActive) throw notFound('Customer');
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    // Availability check — throws if unavailable
    await availabilityService.checkAvailability(
      input.vehicleId,
      input.startDate,
      input.endDate,
    );

    const cost = calculateBookingCost({
      startDate: input.startDate,
      endDate: input.endDate,
      dailyPrice: vehicle.dailyPrice,
      rentalType: input.rentalType,
      pickupLocation: input.pickupLocation,
    });

    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      customer: input.customerId,
      vehicle: input.vehicleId,
      startDate: input.startDate,
      endDate: input.endDate,
      pickupLocation: input.pickupLocation,
      dropoffLocation: input.dropoffLocation,
      pickupTime: input.pickupTime,
      returnTime: input.returnTime,
      rentalType: input.rentalType,
      status: BOOKING_STATUS.PENDING,
      cost,
      notes: input.notes,
    });

    // Increment customer booking counter
    await Customer.findByIdAndUpdate(input.customerId, { $inc: { totalBookings: 1 } });

    return booking.populate(['customer', 'vehicle']);
  }

  /**
   * Returns a paginated, filtered list of bookings.
   */
  async listBookings(query: BookingQueryInput): Promise<ApiResponse<IBookingDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = {};

    if (query.status) filter.status = query.status;
    if (query.customerId) filter.customer = new Types.ObjectId(query.customerId);
    if (query.vehicleId) filter.vehicle = new Types.ObjectId(query.vehicleId);
    if (query.startDate) filter.startDate = { $gte: query.startDate };
    if (query.endDate) filter.endDate = { $lte: query.endDate };

    const sortField = query.sort ?? 'createdAt';
    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('customer', 'firstName lastName email phone')
        .populate('vehicle', 'brand vehicleModel year plateNumber dailyPrice images rentalType')
        .populate('confirmedBy', 'firstName lastName')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'Bookings retrieved successfully',
      data: bookings,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single booking by ID.
   */
  async getBookingById(id: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(id)
      .populate('customer', 'firstName lastName email phone nationalId driverLicense')
      .populate('vehicle', 'brand vehicleModel year plateNumber dailyPrice rentalType images')
      .populate('confirmedBy', 'firstName lastName')
      .populate('completedBy', 'firstName lastName')
      .populate('cancelledBy', 'firstName lastName');

    if (!booking) throw notFound('Booking');
    return booking;
  }

  async getBookingByCode(code: string): Promise<IBookingDocument> {
    const booking = await Booking.findOne({ bookingCode: code.toUpperCase() })
      .populate('customer', 'firstName lastName email phone')
      .populate('vehicle', 'brand vehicleModel year plateNumber images rentalType');

    if (!booking) throw notFound('Booking');
    return booking;
  }

  /**
   * Updates non-critical booking details (pickup/dropoff location, times, notes).
   */
  async updateBooking(id: string, input: UpdateBookingInput): Promise<IBookingDocument> {
    const booking = await Booking.findById(id);
    if (!booking) throw notFound('Booking');

    if (
      booking.status === BOOKING_STATUS.COMPLETED ||
      booking.status === BOOKING_STATUS.CANCELLED
    ) {
      throw badRequest('Cannot update a completed or cancelled booking');
    }

    const updated = await Booking.findByIdAndUpdate(
      id,
      {
        $set: {
          ...(input.pickupLocation && { pickupLocation: input.pickupLocation }),
          ...(input.dropoffLocation !== undefined && { dropoffLocation: input.dropoffLocation }),
          ...(input.pickupTime !== undefined && { pickupTime: input.pickupTime }),
          ...(input.returnTime !== undefined && { returnTime: input.returnTime }),
          ...(input.notes !== undefined && { notes: input.notes }),
        },
      },
      { new: true },
    );
    return updated!;
  }

  /**
   * Confirms a booking — transitions it from PENDING to CONFIRMED.
   * Also sets the vehicle status to RESERVED.
   */
  async confirmBooking(id: string, confirmedByUserId: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(id).populate('vehicle');
    if (!booking) throw notFound('Booking');

    if (booking.status !== BOOKING_STATUS.PENDING) {
      throw badRequest(`Booking is already in '${booking.status}' status and cannot be confirmed`);
    }

    // Extract the vehicle ObjectId whether it's populated or not
    const vehicleId = typeof booking.vehicle === 'object' && booking.vehicle !== null && '_id' in booking.vehicle
      ? String((booking.vehicle as { _id: unknown })._id)
      : String(booking.vehicle);

    // Re-verify availability before confirming
    await availabilityService.checkAvailability(vehicleId, booking.startDate, booking.endDate);

    const updated = await Booking.findByIdAndUpdate(
      id,
      {
        status: BOOKING_STATUS.CONFIRMED,
        confirmedBy: new Types.ObjectId(confirmedByUserId),
      },
      { new: true },
    );

    // Reserve the vehicle
    await Vehicle.findByIdAndUpdate(vehicleId, { status: VEHICLE_STATUS.RESERVED });

    return updated!;
  }

  /**
   * Marks a booking as ACTIVE (vehicle picked up).
   */
  async activateBooking(id: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(id);
    if (!booking) throw notFound('Booking');

    if (booking.status !== BOOKING_STATUS.CONFIRMED) {
      throw badRequest('Only confirmed bookings can be activated');
    }

    const updated = await Booking.findByIdAndUpdate(
      id,
      { status: BOOKING_STATUS.ACTIVE },
      { new: true },
    );

    await Vehicle.findByIdAndUpdate(String(booking.vehicle), { status: VEHICLE_STATUS.ACTIVE_RENTAL });
    return updated!;
  }

  async completeBooking(id: string, completedByUserId: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(id);
    if (!booking) throw notFound('Booking');

    if (booking.status !== BOOKING_STATUS.ACTIVE) {
      throw badRequest('Only active bookings can be completed');
    }

    const updated = await Booking.findByIdAndUpdate(
      id,
      {
        status: BOOKING_STATUS.COMPLETED,
        completedBy: new Types.ObjectId(completedByUserId),
      },
      { new: true },
    );

    await Vehicle.findByIdAndUpdate(String(booking.vehicle), { status: VEHICLE_STATUS.AVAILABLE });
    return updated!;
  }

  /**
   * Cancels a booking with a mandatory reason.
   */
  async cancelBooking(
    id: string,
    input: CancelBookingInput,
    cancelledByUserId: string,
  ): Promise<IBookingDocument> {
    const booking = await Booking.findById(id);
    if (!booking) throw notFound('Booking');

    if (
      booking.status === BOOKING_STATUS.COMPLETED ||
      booking.status === BOOKING_STATUS.CANCELLED
    ) {
      throw badRequest('Booking is already completed or cancelled');
    }

    const updated = await Booking.findByIdAndUpdate(
      id,
      {
        status: BOOKING_STATUS.CANCELLED,
        cancelReason: input.reason,
        cancelledBy: new Types.ObjectId(cancelledByUserId),
      },
      { new: true },
    );

    // Restore vehicle to available if it was reserved or active
    if (
      booking.status === BOOKING_STATUS.CONFIRMED ||
      booking.status === BOOKING_STATUS.ACTIVE
    ) {
      await Vehicle.findByIdAndUpdate(String(booking.vehicle), { status: VEHICLE_STATUS.AVAILABLE });
    }

    // Decrement customer booking counter
    await Customer.findByIdAndUpdate(String(booking.customer), { $inc: { totalBookings: -1 } });

    return updated!;
  }

  /**
   * Returns a customer's booking history.
   */
  async getCustomerBookingHistory(customerId: string): Promise<IBookingDocument[]> {
    return Booking.find({ customer: customerId })
      .populate('vehicle', 'brand vehicleModel year plateNumber images')
      .sort({ createdAt: -1 });
  }
}

export default new BookingService();
