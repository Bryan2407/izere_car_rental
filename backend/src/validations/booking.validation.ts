// ============================================================
// Booking Validation Schemas
// ============================================================

import { z } from 'zod';
import { RENTAL_TYPE } from '../constants';

// HH:MM time format validator
const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM format (e.g. 09:00)')
  .optional();

export const createBookingSchema = z
  .object({
    customerId: z.string().min(1, 'Customer ID is required'),
    vehicleId: z.string().min(1, 'Vehicle ID is required'),
    startDate: z.coerce.date().refine((d) => d >= new Date(), {
      message: 'Start date must be today or in the future',
    }),
    endDate: z.coerce.date(),
    pickupLocation: z.string().min(1, 'Pickup location is required').max(200).trim(),
    dropoffLocation: z.string().max(200).trim().optional(),
    pickupTime: timeSchema,
    returnTime: timeSchema,
    rentalType: z.enum([RENTAL_TYPE.SELF_DRIVE, RENTAL_TYPE.WITH_DRIVER]),
    notes: z.string().max(500).trim().optional(),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export const updateBookingSchema = z.object({
  pickupLocation: z.string().min(1).max(200).trim().optional(),
  dropoffLocation: z.string().max(200).trim().optional(),
  pickupTime: timeSchema,
  returnTime: timeSchema,
  notes: z.string().max(500).trim().optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().min(1, 'Cancellation reason is required').max(500).trim(),
});

export const bookingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
  status: z.string().optional(),
  customerId: z.string().optional(),
  vehicleId: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const availabilityQuerySchema = z
  .object({
    vehicleId: z.string().min(1, 'Vehicle ID is required'),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type BookingQueryInput = z.infer<typeof bookingQuerySchema>;
