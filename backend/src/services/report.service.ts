// ============================================================
// Report Service
// Generates daily, weekly, monthly, yearly reports.
// Returns JSON-ready data structures for future PDF/Excel export.
// ============================================================

import Booking from '../models/Booking.model';
import Payment from '../models/Payment.model';
import Customer from '../models/Customer.model';
import Vehicle from '../models/Vehicle.model';
import { BOOKING_STATUS, PAYMENT_STATUS } from '../constants';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

/**
 * Calculates start/end dates based on the report period.
 */
const getDateRange = (period: ReportPeriod, referenceDate = new Date()): DateRange => {
  const start = new Date(referenceDate);
  const end = new Date(referenceDate);
  end.setHours(23, 59, 59, 999);

  switch (period) {
    case 'daily':
      start.setHours(0, 0, 0, 0);
      return { start, end, label: start.toISOString().split('T')[0] };

    case 'weekly': {
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday start
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(start.getDate() + 6);
      return {
        start,
        end,
        label: `Week of ${start.toISOString().split('T')[0]}`,
      };
    }

    case 'monthly':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(end.getMonth() + 1, 0); // Last day of month
      return {
        start,
        end,
        label: `${start.toLocaleString('default', { month: 'long' })} ${start.getFullYear()}`,
      };

    case 'yearly':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(11, 31);
      return { start, end, label: String(start.getFullYear()) };
  }
};

export class ReportService {
  /**
   * Generates a comprehensive report for the given period.
   */
  async generateReport(period: ReportPeriod, referenceDate?: Date) {
    const { start, end, label } = getDateRange(period, referenceDate);

    const dateFilter = { $gte: start, $lte: end };

    // Run all queries in parallel for performance
    const [
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      totalRevenue,
      totalPayments,
      newCustomers,
      totalCustomers,
      activeVehicles,
      vehiclesByStatus,
      topVehicles,
      recentBookings,
    ] = await Promise.all([
      // Booking counts
      Booking.countDocuments({ createdAt: dateFilter }),
      Booking.countDocuments({ createdAt: dateFilter, status: BOOKING_STATUS.CONFIRMED }),
      Booking.countDocuments({ createdAt: dateFilter, status: BOOKING_STATUS.CANCELLED }),
      Booking.countDocuments({ createdAt: dateFilter, status: BOOKING_STATUS.COMPLETED }),

      // Revenue (sum of completed payments in period)
      Payment.aggregate([
        {
          $match: {
            createdAt: dateFilter,
            status: PAYMENT_STATUS.COMPLETED,
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),

      // Payment count
      Payment.countDocuments({ createdAt: dateFilter, status: PAYMENT_STATUS.COMPLETED }),

      // New customers
      Customer.countDocuments({ createdAt: dateFilter }),

      // Total active customers
      Customer.countDocuments({ isActive: true }),

      // Active vehicles
      Vehicle.countDocuments({ isActive: true }),

      // Vehicle breakdown by status
      Vehicle.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // Top 5 most booked vehicles in period
      Booking.aggregate([
        { $match: { createdAt: dateFilter } },
        { $group: { _id: '$vehicle', bookingCount: { $sum: 1 } } },
        { $sort: { bookingCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'vehicles',
            localField: '_id',
            foreignField: '_id',
            as: 'vehicle',
          },
        },
        { $unwind: '$vehicle' },
        {
          $project: {
            bookingCount: 1,
            'vehicle.brand': 1,
            'vehicle.vehicleModel': 1,
            'vehicle.year': 1,
            'vehicle.plateNumber': 1,
          },
        },
      ]),

      // Recent 10 bookings
      Booking.find({ createdAt: dateFilter })
        .populate('customer', 'firstName lastName')
        .populate('vehicle', 'brand vehicleModel')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const revenue = (totalRevenue[0]?.total as number) ?? 0;
    const cancellationRate =
      totalBookings > 0
        ? parseFloat(((cancelledBookings / totalBookings) * 100).toFixed(2))
        : 0;

    return {
      period,
      label,
      generatedAt: new Date().toISOString(),
      dateRange: {
        start: start.toISOString(),
        end: end.toISOString(),
      },
      bookings: {
        total: totalBookings,
        confirmed: confirmedBookings,
        completed: completedBookings,
        cancelled: cancelledBookings,
        cancellationRate: `${cancellationRate}%`,
      },
      revenue: {
        total: revenue,
        currency: 'RWF',
        totalPayments,
        averagePerBooking:
          completedBookings > 0
            ? parseFloat((revenue / completedBookings).toFixed(2))
            : 0,
      },
      customers: {
        new: newCustomers,
        total: totalCustomers,
      },
      vehicles: {
        total: activeVehicles,
        byStatus: vehiclesByStatus.reduce(
          (acc: Record<string, number>, item: { _id: string; count: number }) => {
            acc[item._id] = item.count;
            return acc;
          },
          {},
        ),
      },
      topVehicles,
      recentBookings,
    };
  }

  /**
   * Generates a revenue breakdown by payment method for a period.
   */
  async getRevenueByMethod(period: ReportPeriod, referenceDate?: Date) {
    const { start, end, label } = getDateRange(period, referenceDate);

    const breakdown = await Payment.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: PAYMENT_STATUS.COMPLETED,
        },
      },
      {
        $group: {
          _id: '$method',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    return { period, label, breakdown };
  }
}

export default new ReportService();
