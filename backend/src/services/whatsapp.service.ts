// ============================================================
// WhatsApp Service
// Sends messages via the official Meta WhatsApp Cloud API.
//
// Responsibilities:
//   - Normalize Rwandan phone numbers to E.164 format
//   - Send approved template messages
//   - Record each attempt in WhatsAppNotification for idempotency
//   - Update delivery/read status when webhook events arrive
//
// What this service does NOT do:
//   - Verify payments (PaymentService responsibility)
//   - Confirm bookings (BookingService / PaymentService responsibility)
//   - Generate or send PDF receipts (future ReceiptService)
// ============================================================

import axios, { AxiosError } from 'axios';
import { Types } from 'mongoose';
import { env } from '../config/env';
import logger from '../utils/logger';
import WhatsAppNotification from '../models/WhatsAppNotification.model';
import Booking from '../models/Booking.model';
import Customer from '../models/Customer.model';
import Vehicle from '../models/Vehicle.model';
import Payment from '../models/Payment.model';
import {
  NOTIFICATION_TYPES,
  WHATSAPP_MESSAGE_STATUS,
} from '../constants';

// ---- Internal types ----

interface TemplateMessagePayload {
  messaging_product: 'whatsapp';
  to: string;
  type: 'template';
  template: {
    name: string;
    language: { code: string };
    components?: unknown[];
  };
}

interface MetaSendResponse {
  messages: Array<{ id: string }>;
}

type BookingConfirmationValues = [
  bookingCode: string,
  customerName: string,
  vehicleName: string,
  rentalType: string,
  pickupLocation: string,
  pickupDateTime: string,
  returnLocation: string,
  returnDateTime: string,
  rentalDays: string,
  dailyRate: string,
  deliveryFee: string,
  totalAmount: string,
  depositPaid: string,
  remainingBalance: string,
  paymentMethod: string,
  transactionReference: string,
];

// ---- Phone number helper ----

/**
 * Normalises a Rwandan (or international) phone number to E.164 format
 * without the leading '+', as required by the Meta WhatsApp API.
 *
 * Examples:
 *   "0781234567"   → "250781234567"
 *   "+250781234567"→ "250781234567"
 *   "250781234567" → "250781234567"
 */
export function normalizePhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');

  // Already has country code 250
  if (digits.startsWith('250') && digits.length === 12) return digits;

  // Local format starting with 0 (Rwanda)
  if (digits.startsWith('0') && digits.length === 10) {
    return `250${digits.slice(1)}`;
  }

  // International format without leading +
  if (digits.length >= 11) return digits;

  // Fallback — return as-is stripped of non-digits
  return digits;
}

function formatDateTime(date: Date | undefined, time: string | undefined): string {
  const dateLabel = date
    ? date.toLocaleDateString('en-RW', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  const timeLabel = time?.trim() ?? '';

  return [dateLabel, timeLabel].filter(Boolean).join(' ');
}

function formatAmount(amount: number | undefined): string {
  return amount === undefined ? '' : `${amount.toLocaleString('en-RW')} RWF`;
}

// ============================================================
// WhatsApp Service Class
// ============================================================

export class WhatsAppService {
  private get apiUrl(): string {
    return `${env.WHATSAPP_API_BASE_URL}/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  }

  private get headers() {
    return {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    };
  }

  // ------------------------------------------------------------------
  // Core send methods
  // ------------------------------------------------------------------

  /**
   * Sends an approved Meta template message.
   * Returns the Meta wamid on success.
   */
  async sendTemplateMessage(
    to: string,
    templateName: string,
    languageCode = 'en',
    components?: unknown[],
  ): Promise<string> {
    const normalizedTo = normalizePhoneNumber(to);

    const payload: TemplateMessagePayload = {
      messaging_product: 'whatsapp',
      to: normalizedTo,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        ...(components ? { components } : {}),
      },
    };

    const response = await axios.post<MetaSendResponse>(this.apiUrl, payload, {
      headers: this.headers,
    });

    return response.data.messages[0]?.id ?? '';
  }

  // ------------------------------------------------------------------
  // High-level notification methods
  // ------------------------------------------------------------------

  /**
   * Sends a booking confirmation WhatsApp message after successful payment.
   *
   * Idempotent — if a BOOKING_CONFIRMED notification already exists for
   * this booking and has been sent successfully, it will not be sent again.
   *
   * WhatsApp failure does NOT throw — it logs the failure and marks the
   * notification record as FAILED so it can be retried later. The booking
   * remains CONFIRMED regardless.
   */
  async sendBookingConfirmation(
    bookingId: Types.ObjectId | string,
    paymentId: Types.ObjectId | string,
  ): Promise<void> {
    const templateName = env.WHATSAPP_BOOKING_CONFIRMED_TEMPLATE;
    if (!templateName) {
      logger.error('[WhatsApp] WHATSAPP_BOOKING_CONFIRMED_TEMPLATE is not configured.');
      return;
    }

    const bookingObjectId =
      typeof bookingId === 'string' ? new Types.ObjectId(bookingId) : bookingId;

    // ---- Idempotency check ----
    const existing = await WhatsAppNotification.findOne({
      booking: bookingObjectId,
      notificationType: NOTIFICATION_TYPES.BOOKING_CONFIRMED,
    });

    if (existing && existing.status === WHATSAPP_MESSAGE_STATUS.SENT) {
      logger.info(`[WhatsApp] Booking confirmation already sent for booking ${bookingId}. Skipping.`);
      return;
    }

    // ---- Load all required data ----
    const [booking, payment] = await Promise.all([
      Booking.findById(bookingObjectId),
      Payment.findById(paymentId),
    ]);

    if (!booking || !payment) {
      logger.error(`[WhatsApp] Missing booking or payment for booking confirmation: ${bookingId}`);
      return;
    }

    const [customer, vehicle] = await Promise.all([
      Customer.findById(booking.customer),
      Vehicle.findById(booking.vehicle),
    ]);

    if (!customer || !vehicle) {
      logger.error(`[WhatsApp] Missing customer or vehicle for booking ${bookingId}`);
      return;
    }

    const recipientPhone = normalizePhoneNumber(customer.phone);
    const vehicleName = `${vehicle.brand} ${vehicle.vehicleModel}`;
    const customerName = `${customer.firstName} ${customer.lastName}`;

    // ---- Create or reuse notification record ----
    let notification = existing;
    if (!notification) {
      notification = await WhatsAppNotification.create({
        booking: bookingObjectId,
        customer: booking.customer,
        notificationType: NOTIFICATION_TYPES.BOOKING_CONFIRMED,
        recipientPhone,
        messageType: env.WHATSAPP_BOOKING_CONFIRMED_TEMPLATE ? 'template' : 'text',
        templateName: env.WHATSAPP_BOOKING_CONFIRMED_TEMPLATE || undefined,
        status: WHATSAPP_MESSAGE_STATUS.PENDING,
        retryCount: existing ? (existing.retryCount ?? 0) + 1 : 0,
      });
    } else {
      // Retry — increment counter and reset status
      await WhatsAppNotification.findByIdAndUpdate(notification._id, {
        $inc: { retryCount: 1 },
        status: WHATSAPP_MESSAGE_STATUS.PENDING,
        failureReason: undefined,
        failedAt: undefined,
      });
    }

    const values: BookingConfirmationValues = [
      booking.bookingCode,
      customerName,
      vehicleName,
      booking.rentalType,
      booking.pickupLocation,
      formatDateTime(booking.startDate, booking.pickupTime),
      booking.dropoffLocation?.trim() || booking.pickupLocation,
      formatDateTime(booking.endDate, booking.returnTime),
      String(booking.cost?.rentalDays ?? ''),
      formatAmount(booking.cost?.dailyPrice),
      // The booking schema defines deliveryFee with a default of 0, so legacy
      // bookings without this optional field retain the same persisted default.
      formatAmount(booking.cost?.deliveryFee ?? 0),
      formatAmount(booking.cost?.totalCost),
      formatAmount(booking.cost?.deposit),
      formatAmount(booking.cost?.remainingBalance),
      payment.method,
      payment.transactionReference ?? payment.providerReference ?? '',
    ];

    const components = [
      {
        type: 'body',
        parameters: values.map((text) => ({ type: 'text', text })),
      },
    ];

    // ---- Send via Meta Cloud API ----
    try {
      const wamid = await this.sendTemplateMessage(customer.phone, templateName, 'en', components);

      await WhatsAppNotification.findByIdAndUpdate(notification._id, {
        status: WHATSAPP_MESSAGE_STATUS.SENT,
        whatsappMessageId: wamid,
        sentAt: new Date(),
      });

      logger.info(`[WhatsApp] Booking confirmation sent for ${booking.bookingCode}. wamid: ${wamid}`);
    } catch (err) {
      const error = err as AxiosError;
      const reason =
        (error.response?.data as Record<string, unknown>)?.error ??
        error.message ??
        'Unknown error';

      await WhatsAppNotification.findByIdAndUpdate(notification._id, {
        status: WHATSAPP_MESSAGE_STATUS.FAILED,
        failedAt: new Date(),
        failureReason: typeof reason === 'object' ? JSON.stringify(reason) : String(reason),
      });

      // Log but do NOT throw — booking confirmation must not depend on WhatsApp
      logger.error(`[WhatsApp] Failed to send booking confirmation for ${booking.bookingCode}:`, reason);
    }
  }

  // ------------------------------------------------------------------
  // Webhook status update
  // ------------------------------------------------------------------

  /**
   * Processes a delivery/read status update from the Meta webhook.
   * Updates the corresponding WhatsAppNotification record.
   */
  async handleStatusUpdate(payload: {
    id: string;          // wamid
    status: string;      // 'sent' | 'delivered' | 'read' | 'failed'
    timestamp: string;
    errors?: Array<{ message: string }>;
  }): Promise<void> {
    const notification = await WhatsAppNotification.findOne({
      whatsappMessageId: payload.id,
    });

    if (!notification) {
      logger.warn(`[WhatsApp] Status update received for unknown wamid: ${payload.id}`);
      return;
    }

    const ts = new Date(parseInt(payload.timestamp, 10) * 1000);

    const update: Record<string, unknown> = { status: payload.status };

    if (payload.status === 'delivered') update.deliveredAt = ts;
    if (payload.status === 'read') update.readAt = ts;
    if (payload.status === 'failed') {
      update.failedAt = ts;
      update.failureReason = payload.errors?.[0]?.message ?? 'Unknown failure';
    }

    await WhatsAppNotification.findByIdAndUpdate(notification._id, update);

    logger.info(`[WhatsApp] Status updated for wamid ${payload.id}: ${payload.status}`);
  }
}

export default new WhatsAppService();
