// ============================================================
// Payment Validation Schemas
// ============================================================

import { z } from 'zod';
import { PAYMENT_METHOD } from '../constants';

export const initiatePaymentSchema = z.object({
  bookingId: z.string().min(1, 'Booking ID is required'),
  amount: z.number().positive('Amount must be positive'),
  method: z.enum([PAYMENT_METHOD.MTN_MOMO, PAYMENT_METHOD.AIRTEL_MONEY]),
  phoneNumber: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15)
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number format'),
});

export const verifyPaymentSchema = z.object({
  transactionReference: z.string().min(1, 'Transaction reference is required'),
});

export const paymentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
  status: z.string().optional(),
  method: z.string().optional(),
  bookingId: z.string().optional(),
  customerId: z.string().optional(),
});

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;
