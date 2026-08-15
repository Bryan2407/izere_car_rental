// ============================================================
// WhatsApp Notification Model
// Tracks every outbound WhatsApp message attempt.
// The unique index on { booking, notificationType } ensures
// idempotency — a customer cannot receive the same notification
// type twice for the same booking even if a webhook fires more
// than once or the server restarts mid-processing.
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { NOTIFICATION_TYPES, WHATSAPP_MESSAGE_STATUS, NotificationType, WhatsAppMessageStatus } from '../constants';

export interface IWhatsAppNotificationDocument extends Document {
  booking: Types.ObjectId;
  customer: Types.ObjectId;
  notificationType: NotificationType;
  recipientPhone: string;
  messageType: 'template' | 'text';
  templateName?: string;
  whatsappMessageId?: string;   // Meta's wamid returned after sending
  status: WhatsAppMessageStatus;
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  failedAt?: Date;
  failureReason?: string;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const whatsAppNotificationSchema = new Schema<IWhatsAppNotificationDocument>(
  {
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
    },
    notificationType: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: [true, 'Notification type is required'],
    },
    recipientPhone: {
      type: String,
      required: [true, 'Recipient phone number is required'],
      trim: true,
    },
    messageType: {
      type: String,
      enum: ['template', 'text'],
      default: 'template',
    },
    templateName: { type: String, trim: true },
    whatsappMessageId: { type: String, trim: true },  // wamid from Meta
    status: {
      type: String,
      enum: Object.values(WHATSAPP_MESSAGE_STATUS),
      default: WHATSAPP_MESSAGE_STATUS.PENDING,
    },
    sentAt: { type: Date },
    deliveredAt: { type: Date },
    readAt: { type: Date },
    failedAt: { type: Date },
    failureReason: { type: String, trim: true },
    retryCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Core idempotency index — one notification type per booking
whatsAppNotificationSchema.index(
  { booking: 1, notificationType: 1 },
  { unique: true },
);

whatsAppNotificationSchema.index({ customer: 1 });
whatsAppNotificationSchema.index({ status: 1 });
whatsAppNotificationSchema.index({ whatsappMessageId: 1 }, { sparse: true });

const WhatsAppNotification: Model<IWhatsAppNotificationDocument> =
  mongoose.model<IWhatsAppNotificationDocument>('WhatsAppNotification', whatsAppNotificationSchema);

export default WhatsAppNotification;
