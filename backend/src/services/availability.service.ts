// ============================================================
// Availability Service
// Checks vehicle availability before confirming any booking.
// ============================================================

import { Types } from 'mongoose';
import Booking from '../models/Booking.model';
import BlockedDate, { IBlockedDateDocument } from '../models/BlockedDate.model';
import Vehicle from '../models/Vehicle.model';
import { BOOKING_STATUS, VEHICLE_STATUS } from '../constants';
import { AppError, notFound } from '../utils/appError';

export class AvailabilityService {
  /**
   * Checks if a vehicle is available for the requested date range.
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

    // 2. Check existing active/confirmed bookings that overlap
    const conflictingBooking = await Booking.findOne({
      vehicle: new Types.ObjectId(vehicleId),
      status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE, BOOKING_STATUS.PENDING] },
      $or: [
        // New booking starts within an existing booking
        { startDate: { $lte: startDate }, endDate: { $gte: startDate } },
        // New booking ends within an existing booking
        { startDate: { $lte: endDate }, endDate: { $gte: endDate } },
        // New booking completely wraps an existing booking
        { startDate: { $gte: startDate }, endDate: { $lte: endDate } },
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
        { startDate: { $lte: startDate }, endDate: { $gte: startDate } },
        { startDate: { $lte: endDate }, endDate: { $gte: endDate } },
        { startDate: { $gte: startDate }, endDate: { $lte: endDate } },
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
   */
  async getAvailableVehicles(
    startDate: Date,
    endDate: Date,
    filters?: { rentalType?: string; transmission?: string; fuelType?: string },
  ): Promise<unknown[]> {
    // Get IDs of vehicles with conflicting bookings
    const bookedVehicleIds = await Booking.distinct('vehicle', {
      status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE, BOOKING_STATUS.PENDING] },
      $or: [
        { startDate: { $lte: startDate }, endDate: { $gte: startDate } },
        { startDate: { $lte: endDate }, endDate: { $gte: endDate } },
        { startDate: { $gte: startDate }, endDate: { $lte: endDate } },
      ],
    });

    // Get IDs of vehicles with overlapping blocked dates
    const blockedVehicleIds = await BlockedDate.distinct('vehicle', {
      $or: [
        { startDate: { $lte: startDate }, endDate: { $gte: startDate } },
        { startDate: { $lte: endDate }, endDate: { $gte: endDate } },
        { startDate: { $gte: startDate }, endDate: { $lte: endDate } },
      ],
    });

    const excludedIds = [...bookedVehicleIds, ...blockedVehicleIds];

    const query: Record<string, unknown> = {
      _id: { $nin: excludedIds },
      isActive: true,
      status: {
        $in: [VEHICLE_STATUS.AVAILABLE],
      },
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
      startDate,
      endDate,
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
