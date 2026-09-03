// ============================================================
// Shared TypeScript Interfaces
// ============================================================

import { Types } from 'mongoose';
import {
  UserRole,
  VehicleStatus,
  RentalType,
  TransmissionType,
  FuelType,
  BookingStatus,
  PaymentStatus,
  PaymentMethod,
  NewsStatus,
  NewsCategory,
  AuditAction,
} from '../constants';

// ---- Generic API Response ----
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
  pagination?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// ---- User / Auth ----
export interface IUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  loginAttempts: number;
  lockUntil?: Date;
  passwordChangedAt?: Date;
  passwordLastChangedAt?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  refreshTokens: string[];
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  // Virtual / methods
  isLocked: boolean;
  incLoginAttempts(): Promise<void>;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface ITokenPayload {
  userId: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

// ---- Vehicle ----
export interface IVehicleImage {
  url: string;
  publicId: string;
  isPrimary: boolean;
}

export interface IVehicle {
  _id: Types.ObjectId;
  brand: string;
  model: string;
  year: number;
  dailyPrice: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  seats: number;
  doors: number;
  images: IVehicleImage[];
  description?: string;
  rentalType: RentalType;
  status: VehicleStatus;
  plateNumber: string;
  color?: string;
  mileage?: number;
  features?: string[];
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ---- Booking ----
export interface IBookingCost {
  rentalDays: number;
  dailyPrice: number;
  rentalCost: number;
  deliveryFee: number;
  deposit: number;
  totalCost: number;
  remainingBalance: number;
}

export interface IBooking {
  _id: Types.ObjectId;
  bookingCode: string;
  customer: Types.ObjectId;
  vehicle: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  pickupLocation: string;
  dropoffLocation?: string;
  rentalType: RentalType;
  status: BookingStatus;
  cost: IBookingCost;
  notes?: string;
  cancelReason?: string;
  confirmedBy?: Types.ObjectId;
  completedBy?: Types.ObjectId;
  cancelledBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ---- Customer ----
export interface ICustomer {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationalId?: string;
  driverLicense?: string;
  address?: string;
  avatar?: string;
  isActive: boolean;
  totalBookings: number;
  createdAt: Date;
  updatedAt: Date;
}

// ---- Payment ----
export interface IPayment {
  _id: Types.ObjectId;
  booking: Types.ObjectId;
  customer: Types.ObjectId;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionReference?: string;
  providerReference?: string;
  phoneNumber: string;
  paymentDate?: Date;
  verifiedAt?: Date;
  webhookPayload?: Record<string, unknown>;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ---- News ----
export interface INews {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category: NewsCategory;
  status: NewsStatus;
  featuredImage?: string;
  featuredImagePublicId?: string;
  tags?: string[];
  publishedAt?: Date;
  author: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ---- Audit Log ----
export interface IAuditLog {
  _id: Types.ObjectId;
  action: AuditAction;
  performedBy: Types.ObjectId;
  targetId?: Types.ObjectId;
  targetModel?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

// ---- Availability ----
export interface IBlockedDate {
  _id: Types.ObjectId;
  vehicle: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  reason: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

// ---- Express Request Extensions ----
export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}
