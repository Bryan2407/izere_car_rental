// ============================================================
// Availability Service
// Checks vehicle availability before confirming any booking.
//
// Availability is based on CALENDAR DAYS, not hours.
// A vehicle is occupied for the entire calendar day on both
// the pickup date and the return date.
// It only becomes available again at 00:00 the day AFTER return.
// ============================================================

import { Types } from 'mongoose';
import Booking from '../models/Booking.model';
import BlockedDate, { IBlockedDateDocument } from '../models/BlockedDate.model';
import Vehicle from '../models/Vehicle.model';
import { BOOKING_STATUS, VEHICLE_STATUS } from '../constants';
import { AppError, notFound } from '../utils/appError';

// ---- Calendar-day normalisation helpers ----

/**
 * Returns 00:00:00.000 on the given date — start of calendar day.
 */
function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Returns 23:59:59.999 on the given date — end of calendar day.
 */
function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export class AvailabilityService {
  /**
   * Checks if a vehicle is available for the requested date range.
   *
   * Uses calendar-day boundaries so that a vehicle reserved on day X
   * is blocked for the entire day X regardless of pickup/return time.
   *
   * Throws an AppError if unavailable, returns true if available.
   */
  async checkAvailability(vehicleId: string, startDate: Date, endDate: Date): Promise<boolean> {
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    // 1. Check vehicle status
    if (vehicle.status === VEHICLE_STATUS.MAINTENANCE || vehicle.status === VEHICLE_STATUS.UNAVAILABLE) {
      throw new AppError(
        `This vehicle is currently unavailable (status: ${vehicle.status})`,
        409,
      );
    }

    // Normalise to calendar-day boundaries for conflict detection
    const reqStart = startOfDay(startDate);
    const reqEnd   = endOfDay(endDate);

    // 2. Check existing active/confirmed/pending bookings that overlap
    const conflictingBooking = await Booking.findOne({
      vehicle: new Types.ObjectId(vehicleId),
      status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE, BOOKING_STATUS.PENDING] },
      $or: [
        // Existing booking starts within our requested range
        { startDate: { $gte: reqStart, $lte: reqEnd } },
        // Existing booking ends within our requested range
        { endDate:   { $gte: reqStart, $lte: reqEnd } },
        // Existing booking completely wraps our requested range
        { startDate: { $lte: reqStart }, endDate: { $gte: reqEnd } },
      ],
    });

    if (conflictingBooking) {
      throw new AppError(
        `Vehicle is already booked from ${conflictingBooking.startDate.toLocaleDateString()} to ${conflictingBooking.endDate.toLocaleDateString()}`,
        409,
      );
    }

    // 3. Check manually blocked dates (e.g. maintenance periods)
    const blockedPeriod = await BlockedDate.findOne({
      vehicle: new Types.ObjectId(vehicleId),
      $or: [
        { startDate: { $gte: reqStart, $lte: reqEnd } },
        { endDate:   { $gte: reqStart, $lte: reqEnd } },
        { startDate: { $lte: reqStart }, endDate: { $gte: reqEnd } },
      ],
    });

    if (blockedPeriod) {
      throw new AppError(
        `Vehicle is blocked during this period: ${blockedPeriod.reason}`,
        409,
      );
    }

    return true;
  }

  /**
   * Returns all available vehicles for a given date range.
   * Uses calendar-day boundaries for conflict detection.
   */
  async getAvailableVehicles(
    startDate: Date,
    endDate: Date,
    filters?: { rentalType?: string; transmission?: string; fuelType?: string },
  ): Promise<unknown[]> {
    const reqStart = startOfDay(startDate);
    const reqEnd   = endOfDay(endDate);

    const overlapFilter = {
      $or: [
        { startDate: { $gte: reqStart, $lte: reqEnd } },
        { endDate:   { $gte: reqStart, $lte: reqEnd } },
        { startDate: { $lte: reqStart }, endDate: { $gte: reqEnd } },
      ],
    };

    // Get IDs of vehicles with conflicting bookings
    const bookedVehicleIds = await Booking.distinct('vehicle', {
      status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE, BOOKING_STATUS.PENDING] },
      ...overlapFilter,
    });

    // Get IDs of vehicles with overlapping blocked dates
    const blockedVehicleIds = await BlockedDate.distinct('vehicle', overlapFilter);

    const excludedIds = [...bookedVehicleIds, ...blockedVehicleIds];

    const query: Record<string, unknown> = {
      _id: { $nin: excludedIds },
      isActive: true,
      status: { $in: [VEHICLE_STATUS.AVAILABLE] },
    };

    if (filters?.rentalType) query.rentalType = filters.rentalType;
    if (filters?.transmission) query.transmission = filters.transmission;
    if (filters?.fuelType) query.fuelType = filters.fuelType;

    return Vehicle.find(query);
  }

  /**
   * Adds a blocked date range for a vehicle (e.g. for maintenance).
   */
  async blockDates(
    vehicleId: string,
    startDate: Date,
    endDate: Date,
    reason: string,
    createdBy: string,
  ): Promise<IBlockedDateDocument> {
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    return BlockedDate.create({
      vehicle: vehicleId,
      startDate: startOfDay(startDate),
      endDate: endOfDay(endDate),
      reason,
      createdBy,
    });
  }

  /**
   * Removes a blocked date entry.
   */
  async unblockDates(blockId: string): Promise<void> {
    const blocked = await BlockedDate.findByIdAndDelete(blockId);
    if (!blocked) throw notFound('Blocked date entry');
  }

  /**
   * Returns all blocked date entries for a vehicle.
   */
  async getBlockedDates(vehicleId: string): Promise<IBlockedDateDocument[]> {
    return BlockedDate.find({ vehicle: vehicleId }).sort({ startDate: 1 });
  }
}

export default new AvailabilityService();
