// ============================================================
// Notification Service
// Delegates channel-specific sending to dedicated services.
// WhatsApp → WhatsAppService (Meta Cloud API)
// Email    → placeholder (replace with Nodemailer when ready)
// SMS      → placeholder (replace with Twilio / Africa's Talking when ready)
// ============================================================

import logger from '../utils/logger';
import whatsAppService from './whatsapp.service';
import { Types } from 'mongoose';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

interface SmsOptions {
  to: string;
  message: string;
}

interface WhatsAppOptions {
  to: string;
  message: string;
}

export class NotificationService {
  // ---- Email (placeholder) ----

  async sendEmail(options: EmailOptions): Promise<void> {
    // TODO: Replace with Nodemailer + SMTP/SendGrid/SES
    logger.info(`[EMAIL PLACEHOLDER] To: ${options.to} | Subject: ${options.subject}`);
  }

  async sendBookingConfirmationEmail(
    email: string,
    customerName: string,
    bookingCode: string,
    startDate: Date,
    endDate: Date,
    vehicleName: string,
  ): Promise<void> {
    await this.sendEmail({
      to: email,
      subject: `Booking Confirmed - ${bookingCode}`,
      html: `
        <h2>Booking Confirmed</h2>
        <p>Dear ${customerName},</p>
        <p>Your booking <strong>${bookingCode}</strong> has been confirmed.</p>
        <p><strong>Vehicle:</strong> ${vehicleName}</p>
        <p><strong>From:</strong> ${startDate.toLocaleDateString()}</p>
        <p><strong>To:</strong> ${endDate.toLocaleDateString()}</p>
        <p>Thank you for choosing Izere Car Rental!</p>
      `,
    });
  }

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    await this.sendEmail({
      to: email,
      subject: 'Password Reset - Izere Car Rental',
      html: `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password. It expires in 10 minutes.</p>
        <a href="${resetUrl}">Reset Password</a>
        <p>If you did not request this, please ignore this email.</p>
      `,
    });
  }

  // ---- SMS (placeholder) ----

  async sendSms(options: SmsOptions): Promise<void> {
    // TODO: Replace with Twilio or Africa's Talking
    logger.info(`[SMS PLACEHOLDER] To: ${options.to} | Message: ${options.message}`);
  }

  async sendBookingConfirmationSms(phone: string, bookingCode: string): Promise<void> {
    await this.sendSms({
      to: phone,
      message: `Izere Car Rental: Your booking ${bookingCode} has been confirmed. Thank you!`,
    });
  }

  async sendPaymentConfirmationSms(phone: string, amount: number, bookingCode: string): Promise<void> {
    await this.sendSms({
      to: phone,
      message: `Izere Car Rental: Payment of ${amount} RWF received for booking ${bookingCode}. Thank you!`,
    });
  }

  // ---- WhatsApp ----

  /**
   * Sends a booking confirmation WhatsApp message.
   * Delegates to WhatsAppService which handles idempotency,
   * notification recording, and failure isolation.
   */
  async sendBookingWhatsApp(
    bookingId: Types.ObjectId | string,
    paymentId: Types.ObjectId | string,
  ): Promise<void> {
    await whatsAppService.sendBookingConfirmation(bookingId, paymentId);
  }

}

export default new NotificationService();
