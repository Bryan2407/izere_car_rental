// ============================================================
// Payment Model
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { PAYMENT_STATUS, PAYMENT_METHOD } from '../constants';

export interface IPaymentDocument extends Document {
  booking: Types.ObjectId;
  customer: Types.ObjectId;
  amount: number;
  currency: string;
  method: string;
  status: string;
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

const paymentSchema = new Schema<IPaymentDocument>(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: [true, 'Booking reference is required'] },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: [true, 'Customer reference is required'] },
    amount: { type: Number, required: [true, 'Payment amount is required'], min: 0 },
    currency: { type: String, default: 'RWF', uppercase: true, trim: true },
    method: { type: String, enum: Object.values(PAYMENT_METHOD), required: [true, 'Payment method is required'] },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING },
    transactionReference: { type: String, unique: true, sparse: true },
    providerReference: { type: String },
    phoneNumber: { type: String, required: [true, 'Phone number is required'], trim: true },
    paymentDate: { type: Date },
    verifiedAt: { type: Date },
    webhookPayload: { type: Schema.Types.Mixed, select: false },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.webhookPayload;
        return ret;
      },
    },
  },
);

paymentSchema.index({ booking: 1 });
paymentSchema.index({ customer: 1 });
paymentSchema.index({ status: 1 });
// transactionReference já tem índice via unique: true + sparse na definição do campo

const Payment: Model<IPaymentDocument> = mongoose.model<IPaymentDocument>('Payment', paymentSchema);
export default Payment;
