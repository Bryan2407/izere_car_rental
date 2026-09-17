// ============================================================
// Vehicle Validation Schemas
// ============================================================

import { z } from 'zod';
import { VEHICLE_STATUS, RENTAL_TYPE, TRANSMISSION_TYPE, FUEL_TYPE } from '../constants';

export const createVehicleSchema = z.object({
  brand: z.string().min(1, 'Brand is required').max(50).trim(),
  vehicleModel: z.string().min(1, 'Model is required').max(50).trim(),
  year: z
    .number()
    .int()
    .min(2000, 'Year must be 2000 or later')
    .max(new Date().getFullYear() + 1),
  dailyPrice: z.number().positive('Daily price must be positive'),
  transmission: z.enum([TRANSMISSION_TYPE.AUTOMATIC, TRANSMISSION_TYPE.MANUAL]),
  fuelType: z.enum([FUEL_TYPE.PETROL, FUEL_TYPE.DIESEL, FUEL_TYPE.ELECTRIC, FUEL_TYPE.HYBRID]),
  seats: z.number().int().min(1).max(20),
  doors: z.number().int().min(1).max(8),
  description: z.string().max(2000).trim().optional(),
  rentalType: z.enum([RENTAL_TYPE.SELF_DRIVE, RENTAL_TYPE.WITH_DRIVER, RENTAL_TYPE.BOTH]),
  plateNumber: z.string().min(1, 'Plate number is required').max(20).toUpperCase().trim(),
  color: z.string().max(30).trim().optional(),
  mileage: z.number().min(0).optional(),
  category: z.string().max(50).trim().optional(),
  categoryId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid category ID').optional(),
  consumption: z.string().max(30).trim().optional(),  // "8.5 L / 100 km"
  luggage: z.number().int().min(0).max(20).optional(),
  airConditioning: z.boolean().optional(),
  features: z.array(z.string().trim()).max(20).optional(),
});

export const updateVehicleSchema = createVehicleSchema.partial();

export const updateVehicleStatusSchema = z.object({
  status: z.enum([
    VEHICLE_STATUS.AVAILABLE,
    VEHICLE_STATUS.RESERVED,
    VEHICLE_STATUS.ACTIVE_RENTAL,
    VEHICLE_STATUS.MAINTENANCE,
    VEHICLE_STATUS.UNAVAILABLE,
  ]),
});

export const vehicleQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
  status: z
    .enum([
      VEHICLE_STATUS.AVAILABLE,
      VEHICLE_STATUS.RESERVED,
      VEHICLE_STATUS.ACTIVE_RENTAL,
      VEHICLE_STATUS.MAINTENANCE,
      VEHICLE_STATUS.UNAVAILABLE,
    ])
    .optional(),
  rentalType: z.enum([RENTAL_TYPE.SELF_DRIVE, RENTAL_TYPE.WITH_DRIVER, RENTAL_TYPE.BOTH]).optional(),
  transmission: z.enum([TRANSMISSION_TYPE.AUTOMATIC, TRANSMISSION_TYPE.MANUAL]).optional(),
  fuelType: z
    .enum([FUEL_TYPE.PETROL, FUEL_TYPE.DIESEL, FUEL_TYPE.ELECTRIC, FUEL_TYPE.HYBRID])
    .optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  search: z.string().trim().optional(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;
export type VehicleQueryInput = z.infer<typeof vehicleQuerySchema>;
