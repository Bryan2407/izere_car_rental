// ============================================================
// Customer Validation Schemas
// ============================================================

import { z } from 'zod';

export const createCustomerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50).trim(),
  lastName: z.string().min(1, 'Last name is required').max(50).trim(),
  email: z.string().email('Invalid email').toLowerCase().trim(),
  phone: z.string().min(10, 'Phone must be at least 10 digits').max(15).trim(),
  nationalId: z.string().max(20).trim().optional(),
  driverLicense: z.string().max(30).trim().optional(),
  address: z.string().max(200).trim().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial().omit({ email: true });

export const customerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
  search: z.string().trim().optional(),
  isActive: z.coerce.boolean().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
