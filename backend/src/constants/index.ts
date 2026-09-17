// ============================================================
// Global Application Constants
// ============================================================

export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  MANAGER: 'manager',
  STAFF: 'staff',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const VEHICLE_STATUS = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  ACTIVE_RENTAL: 'active_rental',
  MAINTENANCE: 'maintenance',
  UNAVAILABLE: 'unavailable',
} as const;

export type VehicleStatus = (typeof VEHICLE_STATUS)[keyof typeof VEHICLE_STATUS];

export const LISTING_TYPE = {
  RENT: 'rent',
  SALE: 'sale',
} as const;

export type ListingType = (typeof LISTING_TYPE)[keyof typeof LISTING_TYPE];

export const SALE_STATUS = {
  AVAILABLE: 'available',
  SOLD: 'sold',
  RESERVED: 'reserved',
  UNAVAILABLE: 'unavailable',
} as const;

export type SaleStatus = (typeof SALE_STATUS)[keyof typeof SALE_STATUS];

export const RENTAL_TYPE = {
  SELF_DRIVE: 'self_drive',
  WITH_DRIVER: 'with_driver',
  BOTH: 'both',
} as const;

export type RentalType = (typeof RENTAL_TYPE)[keyof typeof RENTAL_TYPE];

export const TRANSMISSION_TYPE = {
  AUTOMATIC: 'automatic',
  MANUAL: 'manual',
} as const;

export type TransmissionType = (typeof TRANSMISSION_TYPE)[keyof typeof TRANSMISSION_TYPE];

export const FUEL_TYPE = {
  PETROL: 'petrol',
  DIESEL: 'diesel',
  ELECTRIC: 'electric',
  HYBRID: 'hybrid',
} as const;

export type FuelType = (typeof FUEL_TYPE)[keyof typeof FUEL_TYPE];

export const BOOKING_STATUS = {
  PENDING_PAYMENT: 'pending_payment', // booking created, awaiting deposit
  PENDING: 'pending',                 // legacy alias — kept for backward compat
  CONFIRMED: 'confirmed',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',                 // payment window elapsed without payment
} as const;

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD = {
  MTN_MOMO: 'mtn_momo',
  AIRTEL_MONEY: 'airtel_money',
} as const;

export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const NEWS_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
} as const;

export type NewsStatus = (typeof NEWS_STATUS)[keyof typeof NEWS_STATUS];

export const NEWS_CATEGORY = {
  PROMOTION: 'promotion',
  NEW_VEHICLE: 'new_vehicle',
  DISCOUNT: 'discount',
  ANNOUNCEMENT: 'announcement',
  GENERAL: 'general',
} as const;

export type NewsCategory = (typeof NEWS_CATEGORY)[keyof typeof NEWS_CATEGORY];

export const AUDIT_ACTIONS = {
  USER_LOGIN: 'user_login',
  USER_LOGOUT: 'user_logout',
  USER_CREATED: 'user_created',
  USER_UPDATED: 'user_updated',
  USER_DELETED: 'user_deleted',
  VEHICLE_CREATED: 'vehicle_created',
  VEHICLE_UPDATED: 'vehicle_updated',
  VEHICLE_DELETED: 'vehicle_deleted',
  VEHICLE_CATEGORY_CREATED: 'vehicle_category_created',
  SALE_LISTING_CREATED: 'sale_listing_created',
  SALE_LISTING_UPDATED: 'sale_listing_updated',
  SALE_LISTING_DELETED: 'sale_listing_deleted',
  BOOKING_CREATED: 'booking_created',
  BOOKING_CONFIRMED: 'booking_confirmed',
  BOOKING_CANCELLED: 'booking_cancelled',
  BOOKING_COMPLETED: 'booking_completed',
  PAYMENT_CREATED: 'payment_created',
  PAYMENT_VERIFIED: 'payment_verified',
  CUSTOMER_DELETED: 'customer_deleted',
  REPORT_GENERATED: 'report_generated',
  NEWS_PUBLISHED: 'news_published',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

// Deposit is 20% of total rental cost
export const DEPOSIT_PERCENTAGE = 0.2;

export const NOTIFICATION_TYPES = {
  BOOKING_CONFIRMED: 'booking_confirmed',
  PAYMENT_RECEIVED: 'payment_received',
  BOOKING_REMINDER: 'booking_reminder',
  BOOKING_CANCELLED: 'booking_cancelled',
  PAYMENT_FAILED: 'payment_failed',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const WHATSAPP_MESSAGE_STATUS = {
  PENDING: 'pending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  FAILED: 'failed',
} as const;

export type WhatsAppMessageStatus = (typeof WHATSAPP_MESSAGE_STATUS)[keyof typeof WHATSAPP_MESSAGE_STATUS];

// Pagination defaults
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

// Token cookie names
export const REFRESH_TOKEN_COOKIE = 'izere_refresh_token';

// Allowed image MIME types
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_VEHICLE_IMAGES = 8;
